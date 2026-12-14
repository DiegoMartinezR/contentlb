import { Fetch } from "sode-extend-react";
import { toast } from "sonner";

/**
 * Límites máximos por operación en Soles (PEN) para billeteras digitales en Izipay
 */
export const IZIPAY_YAPE_MAX_PEN = 2000;
export const IZIPAY_PLIN_MAX_PEN = 5000;

/**
 * Determina qué métodos de pago de Izipay corresponden según la moneda y el monto total.
 * - USD: solo tarjetas (CARD)
 * - PEN <= S/ 2,000: Tarjetas, QR, Yape y Plin (CARD,QR,YAPE_CODE,PAGO_PUSH)
 * - PEN > S/ 2,000 y <= S/ 5,000: Tarjetas y Plin (CARD,PAGO_PUSH)
 * - PEN > S/ 5,000: solo Tarjetas (CARD)
 */
export const getIzipayPaymentAvailability = (currency = "PEN", amount = 0) => {
    const normalizedCurrency = String(currency || "PEN").trim().toUpperCase();
    const numericAmount = parseFloat(amount || 0);
    const isPen = normalizedCurrency === "PEN";

    const allowYape = isPen && numericAmount <= IZIPAY_YAPE_MAX_PEN;
    const allowQr = isPen && numericAmount <= IZIPAY_YAPE_MAX_PEN;
    const allowPlin = isPen && numericAmount <= IZIPAY_PLIN_MAX_PEN;

    return {
        currency: normalizedCurrency,
        amount: numericAmount,
        allowCards: true,
        allowYape,
        allowPlin,
        allowQr,
    };
};

/**
 * Carga dinámicamente el SDK oficial de Izipay Web Core (Nuevo Botón de Pagos)
 */
const loadIzipayWebCoreSDK = (sandboxMode = true) => {
    return new Promise((resolve, reject) => {
        if (typeof window !== "undefined" && window.Izipay) {
            resolve(window.Izipay);
            return;
        }

        const scriptId = "izipay-digital-sdk";
        if (document.getElementById(scriptId)) {
            const check = setInterval(() => {
                if (window.Izipay) {
                    clearInterval(check);
                    resolve(window.Izipay);
                }
            }, 50);
            setTimeout(() => {
                clearInterval(check);
                if (window.Izipay) resolve(window.Izipay);
                else reject(new Error("Timeout esperando inicialización del SDK de Izipay."));
            }, 8000);
            return;
        }

        const script = document.createElement("script");
        script.id = scriptId;
        script.type = "text/javascript";
        script.src = sandboxMode
            ? "https://sandbox-checkout.izipay.pe/payments/v1/js/index.js"
            : "https://checkout.izipay.pe/payments/v1/js/index.js";

        script.onload = () => {
            const check = setInterval(() => {
                if (window.Izipay) {
                    clearInterval(check);
                    resolve(window.Izipay);
                }
            }, 50);
            setTimeout(() => {
                clearInterval(check);
                if (window.Izipay) resolve(window.Izipay);
                else reject(new Error("Error al inicializar Izipay SDK."));
            }, 6000);
        };

        script.onerror = () => {
            reject(new Error("No se pudo descargar la librería de pagos de Izipay."));
        };

        document.head.appendChild(script);
    });
};

/**
 * Asegura la existencia del contenedor DOM para el checkout de Izipay
 */
const ensurePaymentContainer = (id = "izipay-checkout-container") => {
    let container = document.getElementById(id);
    if (!container) {
        container = document.createElement("div");
        container.id = id;
        document.body.appendChild(container);
    }
    return container;
};

/**
 * Procesa el pago completo con Izipay Web Core (Nuevo Botón de Pagos)
 *
 * @param {Object} request Datos de la orden, cliente, carrito y dirección
 * @returns {Promise} Resuelve con { status: true, data: sale } o rechaza con mensaje de error
 */
export const processIzipayPayment = (request) => {
    return new Promise(async (resolve, reject) => {
        try {
            console.log("🔄 Iniciando proceso de pago con Izipay Web Core...", request);

            // 1. Obtener token de sesión y pre-registrar la orden en el backend
            const tokenResponse = await Fetch("./api/izipay/checkout-token", {
                method: "POST",
                body: JSON.stringify(request),
            });

            if (!tokenResponse.status || !tokenResponse.result?.token) {
                const errorMsg = tokenResponse.result?.message || "No se pudo generar la sesión de pago de Izipay.";
                console.error("❌ Error al solicitar token a Izipay:", tokenResponse);
                toast.error("Error al iniciar pago", {
                    description: errorMsg,
                    duration: 5000,
                    position: "top-right",
                    richColors: true,
                });
                reject(errorMsg);
                return;
            }

            const tokenResult = tokenResponse.result;
            console.log("✅ Token de pago obtenido de Izipay Web Core:", {
                orderNumber: tokenResult.orderNumber,
                amount: tokenResult.amount,
                currency: tokenResult.currency,
            });

            const isSandbox = tokenResult.sandboxMode !== false;
            await loadIzipayWebCoreSDK(isSandbox);

            const IzipayClass = window.Izipay;
            if (!IzipayClass) {
                throw new Error("El SDK de Izipay Web Core no pudo ser cargado.");
            }

            ensurePaymentContainer("izipay-checkout-container");

            // Normalización de tipo y número de documento requerida por Izipay
            const normalizeDocType = (type) => {
                const raw = String(type || "DNI").trim().toUpperCase();
                if (raw === "DNI") return "DNI";
                if (raw === "CE" || raw === "CARNET DE EXTRANJERIA" || raw === "CARNET_EXTRANJERIA") return "CE";
                if (raw === "RUC") return "RUC";
                if (raw === "PASAPORTE" || raw === "PASSPORT") return "PASAPORTE";
                if (raw === "OTROS") return "OTROS";
                return "DNI";
            };

            let validDocType = normalizeDocType(request.documentType || request.document_type);
            let cleanDoc = String(request.document || request.dni || request.document_number || "12345678").trim();

            if (validDocType === "DNI") {
                cleanDoc = cleanDoc.replace(/\D/g, "");
                if (cleanDoc.length !== 8) {
                    if (cleanDoc.length === 11) {
                        validDocType = "RUC";
                    } else {
                        cleanDoc = cleanDoc.padEnd(8, "0").slice(0, 8);
                        if (cleanDoc === "00000000") cleanDoc = "12345678";
                    }
                }
            } else if (validDocType === "RUC") {
                cleanDoc = cleanDoc.replace(/\D/g, "");
                if (cleanDoc.length !== 11) {
                    cleanDoc = cleanDoc.padEnd(11, "0").slice(0, 11);
                }
            }

            let phoneStr = String(request.phone || request.cellPhoneNumber || "999999999").replace(/\D/g, "");
            if (phoneStr.length < 9) {
                phoneStr = "999999999";
            } else if (phoneStr.length > 9) {
                phoneStr = phoneStr.slice(-9);
            }

            const emailStr = (request.email && request.email.includes("@")) ? request.email.trim() : "cliente@ejemplo.com";
            const firstName = String(request.name || "Cliente").trim() || "Cliente";
            const lastName = String(request.lastname || request.lastName || "").trim() || " ";
            const street = String(request.address || "Av. Principal 123").trim() || "Av. Principal 123";
            const city = String(request.district || request.province || "Lima").trim() || "Lima";
            const state = String(request.province || request.department || "Lima").trim() || "Lima";

            const resolvedCurrency = String(tokenResult.currency || "PEN").trim().toUpperCase();
            const resolvedAmount = parseFloat(tokenResult.amount || 0);
            const availability = getIzipayPaymentAvailability(resolvedCurrency, resolvedAmount);
            const showMethodsEnum = IzipayClass.enums?.showMethods || {};
            const cardMethod = showMethodsEnum.CARD || "CARD";
            const qrMethod = showMethodsEnum.QR || "QR";
            const yapeCodeMethod = showMethodsEnum.YAPE_CODE || "YAPE_CODE";
            const pagoPushMethod = showMethodsEnum.PAGO_PUSH || "PAGO_PUSH";

            let resolvedPayMethod = `${cardMethod},${qrMethod},${yapeCodeMethod},${pagoPushMethod}`;
            if (!availability.allowPlin) {
                // Moneda USD o monto en PEN superior al tope de Plin (S/ 5,000): solo Tarjetas
                resolvedPayMethod = cardMethod;
            } else if (!availability.allowYape) {
                // Moneda PEN entre S/ 2,000.01 y S/ 5,000: Tarjetas y Plin (sin Yape ni QR)
                resolvedPayMethod = `${cardMethod},${pagoPushMethod}`;
            }

            const iziConfig = {
                config: {
                    transactionId: tokenResult.transactionId,
                    action: IzipayClass.enums?.payActions?.PAY || "pay",
                    merchantCode: tokenResult.merchantCode,
                    order: {
                        orderNumber: tokenResult.orderNumber,
                        currency: resolvedCurrency,
                        amount: String(tokenResult.amount),
                        processType: IzipayClass.enums?.processType?.AUTHORIZATION || "AT",
                        merchantBuyerId: tokenResult.merchantBuyerId || ("MB" + tokenResult.orderNumber),
                        dateTimeTransaction: String(tokenResult.dateTimeTransaction || Date.now() * 1000).slice(0, 16),
                        payMethod: resolvedPayMethod,
                    },
                    billing: {
                        firstName: firstName,
                        lastName: lastName,
                        email: emailStr,
                        phoneNumber: phoneStr,
                        street: street,
                        city: city,
                        state: state,
                        country: "PE",
                        postalCode: "15000",
                        document: cleanDoc,
                        documentType: validDocType,
                    },
                    shipping: {
                        firstName: firstName,
                        lastName: lastName,
                        email: emailStr,
                        phoneNumber: phoneStr,
                        street: street,
                        city: city,
                        state: state,
                        country: "PE",
                        postalCode: "15000",
                        document: cleanDoc,
                        documentType: validDocType,
                    },
                    render: {
                        typeForm: IzipayClass.enums?.typeForm?.POP_UP || "pop-up",
                        container: "#izipay-checkout-container",
                        showButtonProcessForm: false,
                        redirectUrls: {
                            onSuccess: window.location.href,
                            onError: window.location.href,
                            onCancel: window.location.href,
                        },
                    },
                    urlRedirect: window.location.href,
                    urlIPN: tokenResult.urlIPN || `${window.location.origin}/api/izipay/webhook`,
                    appearance: {
                        customize: {
                            visibility: {
                                hideTestCards: !isSandbox,
                            },
                        },
                    },
                    ...(tokenResult.signature ? {
                        cardSelector: {
                            signature: tokenResult.signature,
                        },
                    } : {}),
                },
            };

            console.log("🚀 Desplegando Checkout Izipay Web Core:", iziConfig);
            const checkout = new IzipayClass({ config: iziConfig.config });

            let paymentResolved = false;

            const callbackResponsePayment = async (response) => {
                if (paymentResolved) return;
                console.log("📥 Respuesta de Izipay Web Core:", response);

                const code = response?.code;
                const status = String(response?.status || response?.orderStatus || "").toUpperCase();

                if (code === "00" || status === "SUCCESS" || status === "PAID" || status === "AUTHORISED") {
                    paymentResolved = true;
                    toast.info("Verificando pago...", {
                        description: "Registrando la orden en el sistema...",
                        duration: 3000,
                        position: "top-right",
                    });

                    try {
                        const confirmResponse = await Fetch("./api/izipay/confirm", {
                            method: "POST",
                            body: JSON.stringify({
                                ...request,
                                orderNumber: tokenResult.orderNumber,
                                transactionId: tokenResult.transactionId,
                                clientAnswer: response,
                            }),
                        });

                        if (!confirmResponse.status || !confirmResponse.result?.sale) {
                            const errMsg = confirmResponse.result?.message || "No se pudo registrar la venta.";
                            toast.error("Error al registrar venta", {
                                description: errMsg,
                                duration: 4000,
                                position: "top-right",
                                richColors: true,
                            });
                            reject(errMsg);
                            return;
                        }

                        const sale = confirmResponse.result.sale;
                        toast.success("¡Pago exitoso!", {
                            description: `Tu pedido #${sale.code} ha sido registrado exitosamente.`,
                            duration: 4000,
                            position: "top-right",
                            richColors: true,
                        });

                        resolve({
                            status: true,
                            data: sale,
                            orderNumber: sale.code,
                        });
                    } catch (err) {
                        console.error("❌ Error confirmando pago:", err);
                        reject(err.message || "Error al confirmar orden.");
                    }
                } else if (code || status) {
                    const rawMsg = response?.messageUser || response?.message || "";
                    let errMsg = "La transacción fue denegada por la pasarela de pagos.";
                    if (rawMsg && !rawMsg.toLowerCase().includes("no configurado")) {
                        errMsg = rawMsg;
                    } else {
                        const orderState = response?.response?.order?.[0]?.stateMessage;
                        if (orderState) {
                            errMsg = `Pago ${orderState.toLowerCase()}. Verifique los datos de su tarjeta o intente con otro método.`;
                        }
                    }
                    toast.error("Pago denegado", {
                        description: errMsg,
                        duration: 5000,
                        position: "top-right",
                        richColors: true,
                    });
                    reject(errMsg);
                }
            };

            checkout.LoadForm({
                authorization: tokenResult.token,
                keyRSA: tokenResult.keyRSA || "RSA",
                callbackResponse: callbackResponsePayment,
            });

            if (typeof checkout.onCancel === "function") {
                checkout.onCancel(() => {
                    console.log("⚠️ Pago cancelado por el usuario.");
                    reject("Pago cancelado por el usuario.");
                });
            }
            if (typeof checkout.onError === "function") {
                checkout.onError((err) => {
                    console.error("❌ Error en formulario Izipay:", err);
                });
            }

        } catch (error) {
            console.error("❌ Excepción en processIzipayPayment:", error);
            const msg = error.message || "Error inesperado al conectar con Izipay.";
            toast.error("Error en Izipay", {
                description: msg,
                duration: 4000,
                position: "top-right",
                richColors: true,
            });
            reject(msg);
        }
    });
};

export default processIzipayPayment;
