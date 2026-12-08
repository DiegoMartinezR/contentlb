import React, { useEffect, useRef, useState } from "react";
import ReactModal from "react-modal";
import {
    X,
    ChevronLeft,
    ChevronRight,
    Mail,
    Loader2,
    AlertCircle,
} from "lucide-react";
import Swal from "sweetalert2";
import SubscriptionsRest from "../../../Actions/SubscriptionsRest";
import HtmlContent from "../../../Utils/HtmlContent";
import General from "../../../Utils/General";
import AdImpressionHelper from "../../../Utils/AdImpressionHelper";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const AdSubscriptionLarbis = ({ data, items = [], generals = [] }) => {
    const [modalOpen, setModalOpen] = useState(false);
    const [hasShown, setHasShown] = useState(false);
    const [adsToShow, setAdsToShow] = useState([]);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [pageReady, setPageReady] = useState(false);
    const recordedImpressionsRef = useRef(new Set());

    // Estado del formulario de suscripción
    const [email, setEmail] = useState("");
    const [acceptedPolicy, setAcceptedPolicy] = useState(false);
    const [errors, setErrors] = useState({ email: "", policy: "" });
    const [saving, setSaving] = useState(false);
    const [isFormFocused, setIsFormFocused] = useState(false);
    const [policyModalOpen, setPolicyModalOpen] = useState(false);

    // Esperar a que la página esté completamente cargada
    useEffect(() => {
        if (document.readyState === "complete") {
            const timer = setTimeout(() => setPageReady(true), 500);
            return () => clearTimeout(timer);
        }

        const handleLoad = () => {
            setTimeout(() => setPageReady(true), 500);
        };

        window.addEventListener("load", handleLoad);
        return () => window.removeEventListener("load", handleLoad);
    }, []);

    // Filtrar anuncios válidos (con imagen y dentro de rango de fechas)
    useEffect(() => {
        const validAds = (Array.isArray(items) ? items : []).filter(
            (item) => item && item.image
        );

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const dateFilteredAds = validAds.filter((ad) => {
            if (!ad.date_begin && !ad.date_end) {
                return true;
            }

            const dateBegin = ad.date_begin
                ? new Date(ad.date_begin + "T00:00:00")
                : null;
            const dateEnd = ad.date_end
                ? new Date(ad.date_end + "T23:59:59")
                : null;

            if (dateBegin && today < dateBegin) {
                return false;
            }

            if (dateEnd && now > dateEnd) {
                return false;
            }

            return true;
        });

        // Filtrar por límite de apariciones global (cuenta por igual en cualquier página)
        const eligibleAds = dateFilteredAds.filter((ad) =>
            AdImpressionHelper.canShow(ad)
        );

        setAdsToShow(eligibleAds);
    }, [items]);

    // Registrar aparición global cada vez que un anuncio se visualiza en el modal (una vez por carga)
    useEffect(() => {
        if (!modalOpen || adsToShow.length === 0) return;

        const activeAd = adsToShow[currentSlide];
        if (!activeAd) return;

        const adKey = String(activeAd.id || activeAd.image || "");
        if (adKey && !recordedImpressionsRef.current.has(adKey)) {
            recordedImpressionsRef.current.add(adKey);
            AdImpressionHelper.recordImpression(activeAd);
        }
    }, [modalOpen, currentSlide, adsToShow]);

    // Programar apertura del modal según los segundos configurados en el primer anuncio
    useEffect(() => {
        if (!pageReady) return;
        if (adsToShow.length === 0 || hasShown) return;

        const firstAd = adsToShow[0];
        const delay = (firstAd.seconds || 0) * 1000;

        const timer = setTimeout(() => {
            setModalOpen(true);
            setHasShown(true);
        }, delay);

        return () => clearTimeout(timer);
    }, [adsToShow, hasShown, pageReady]);

    // Autoplay para múltiples slides (se pausa si el usuario está escribiendo o leyendo la política)
    useEffect(() => {
        if (!modalOpen || adsToShow.length <= 1 || isFormFocused || policyModalOpen) {
            return;
        }

        const currentAd = adsToShow[currentSlide];
        const slideDelay = (currentAd?.seconds || 5) * 1000;

        const timer = setTimeout(() => {
            setCurrentSlide((prev) => (prev + 1) % adsToShow.length);
        }, slideDelay);

        return () => clearTimeout(timer);
    }, [modalOpen, adsToShow.length, currentSlide, isFormFocused, policyModalOpen]);

    const nextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % adsToShow.length);
    };

    const prevSlide = () => {
        setCurrentSlide(
            (prev) => (prev - 1 + adsToShow.length) % adsToShow.length
        );
    };

    const closeModal = () => {
        setModalOpen(false);
    };

    const handleAdClick = (link) => {
        if (link) {
            window.open(link, "_blank", "noopener,noreferrer");
        }
    };

    const validateForm = (emailVal = email, policyVal = acceptedPolicy) => {
        const nextErrors = { email: "", policy: "" };
        const trimmed = (emailVal || "").trim();

        if (!trimmed) {
            nextErrors.email = "Por favor, ingresa tu correo electrónico.";
        } else if (!EMAIL_REGEX.test(trimmed)) {
            nextErrors.email = "Por favor, ingresa un correo electrónico válido.";
        }

        if (!policyVal) {
            nextErrors.policy =
                "Debes aceptar la política de privacidad para suscribirte.";
        }

        setErrors(nextErrors);
        return !nextErrors.email && !nextErrors.policy;
    };

    const handleEmailChange = (e) => {
        const value = e.target.value;
        setEmail(value);
        if (errors.email) {
            const trimmed = value.trim();
            if (trimmed && EMAIL_REGEX.test(trimmed)) {
                setErrors((prev) => ({ ...prev, email: "" }));
            }
        }
    };

    const handlePolicyChange = (e) => {
        const checked = e.target.checked;
        setAcceptedPolicy(checked);
        if (checked && errors.policy) {
            setErrors((prev) => ({ ...prev, policy: "" }));
        }
    };

    const onEmailSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;

        if (!validateForm(email, acceptedPolicy)) {
            return;
        }

        setSaving(true);
        try {
            const subscriptionsRest = new SubscriptionsRest();
            const result = await subscriptionsRest.save({
                email: email.trim(),
            });
            setSaving(false);

            if (!result) {
                Swal.fire({
                    title: "Error",
                    text: "No se pudo completar tu suscripción. Por favor, inténtalo nuevamente.",
                    icon: "error",
                    confirmButtonColor: "#171717",
                    confirmButtonText: "Entendido",
                });
                return;
            }

            Swal.fire({
                title: "¡Suscripción exitosa!",
                text: "Te has suscrito correctamente a nuestro boletín.",
                icon: "success",
                confirmButtonColor: "#171717",
                confirmButtonText: "Aceptar",
            });

            setEmail("");
            setAcceptedPolicy(false);
            setErrors({ email: "", policy: "" });
            closeModal();
        } catch (error) {
            setSaving(false);
            console.error("AdSubscriptionLarbis: Error al suscribir:", error);
            Swal.fire({
                title: "Error",
                text: "Ocurrió un problema al registrar tu correo. Inténtalo de nuevo.",
                icon: "error",
                confirmButtonColor: "#171717",
                confirmButtonText: "Aceptar",
            });
        }
    };

    const privacyPolicyHtml =
        generals?.find((x) => x.correlative === "privacy_policy")?.description ||
        (typeof General !== "undefined" ? General.get("privacy_policy") : "") ||
        "No hay política de privacidad configurada.";

    if (adsToShow.length === 0) return null;

    const hasInvasiveAd = adsToShow.some((ad) => ad.invasivo);

    return (
        <>
            <ReactModal
                isOpen={modalOpen}
                shouldCloseOnOverlayClick={!hasInvasiveAd && !policyModalOpen}
                shouldCloseOnEsc={!hasInvasiveAd && !policyModalOpen}
                onRequestClose={closeModal}
                contentLabel="Anuncio de suscripción"
                className="relative bg-white w-[92%] sm:w-[90%] max-w-4xl max-h-[90vh] outline-none shadow-2xl rounded-2xl overflow-visible mx-auto"
                overlayClassName="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-6"
                ariaHideApp={false}
            >
                {/* Botón de cerrar */}
                <button
                    type="button"
                    onClick={closeModal}
                    className="absolute -top-3 -right-3 md:-top-4 md:-right-4 z-[9999] w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-white text-gray-700 rounded-full shadow-xl border border-gray-100 hover:bg-gray-50 hover:scale-110 hover:text-red-500 transition-all duration-300 flex items-center justify-center group cursor-pointer"
                    aria-label="Cerrar anuncio"
                >
                    <X
                        size={20}
                        strokeWidth={2.5}
                        className="transition-transform group-hover:rotate-90 duration-300"
                    />
                </button>

                {/* Contenedor Principal */}
                <div className="w-full max-h-[88vh] bg-white rounded-2xl overflow-y-auto md:overflow-hidden relative">
                    {/* Slides Container */}
                    <div className="relative">
                        {adsToShow.map((ad, index) => (
                            <div
                                key={ad.id || index}
                                className={`transition-all duration-500 ease-in-out ${
                                    index === currentSlide
                                        ? "opacity-100 relative"
                                        : "opacity-0 absolute inset-0 pointer-events-none"
                                }`}
                            >
                                <AdSubscriptionContent
                                    ad={ad}
                                    email={email}
                                    acceptedPolicy={acceptedPolicy}
                                    errors={errors}
                                    saving={saving}
                                    slideIndex={index}
                                    onEmailChange={handleEmailChange}
                                    onPolicyChange={handlePolicyChange}
                                    onSubmit={onEmailSubmit}
                                    onOpenPolicy={() => setPolicyModalOpen(true)}
                                    onAdClick={handleAdClick}
                                    onFocusChange={setIsFormFocused}
                                />
                            </div>
                        ))}
                    </div>

                    {/* Flechas de navegación */}
                    {adsToShow.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={prevSlide}
                                className={`absolute left-2 md:left-4 ${adsToShow[currentSlide]?.only_image ? "top-1/2" : "top-28 sm:top-36 md:top-1/2"} -translate-y-1/2 z-30 p-2 md:p-2.5 rounded-full bg-white/90 hover:bg-primary text-gray-700 hover:text-white transition-all duration-300 hover:scale-110 shadow-lg group cursor-pointer`}
                                aria-label="Anterior"
                            >
                                <ChevronLeft className="w-5 h-5 md:w-6 md:h-6 transition-transform group-hover:-translate-x-0.5" />
                            </button>

                            <button
                                type="button"
                                onClick={nextSlide}
                                className={`absolute right-2 md:right-4 ${adsToShow[currentSlide]?.only_image ? "top-1/2" : "top-28 sm:top-36 md:top-1/2"} -translate-y-1/2 z-30 p-2 md:p-2.5 rounded-full bg-white/90 hover:bg-primary text-gray-700 hover:text-white transition-all duration-300 hover:scale-110 shadow-lg group cursor-pointer`}
                                aria-label="Siguiente"
                            >
                                <ChevronRight className="w-5 h-5 md:w-6 md:h-6 transition-transform group-hover:translate-x-0.5" />
                            </button>
                        </>
                    )}

                    {/* Indicadores de slides */}
                    {adsToShow.length > 1 && (
                        <div className="flex md:absolute md:bottom-4 md:left-1/2 md:-translate-x-1/2 justify-center py-3 md:py-0 z-30 space-x-2 bg-white md:bg-transparent">
                            {adsToShow.map((_, index) => (
                                <button
                                    type="button"
                                    key={index}
                                    onClick={() => setCurrentSlide(index)}
                                    className={`transition-all duration-300 rounded-full cursor-pointer ${
                                        index === currentSlide
                                            ? "w-8 h-2.5 bg-primary"
                                            : "w-2.5 h-2.5 bg-gray-300 hover:bg-gray-400"
                                    }`}
                                    aria-label={`Ir al anuncio ${index + 1}`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </ReactModal>

            {/* Modal de Política de Privacidad */}
            <ReactModal
                isOpen={policyModalOpen}
                onRequestClose={() => setPolicyModalOpen(false)}
                contentLabel="Política de privacidad"
                className="relative bg-white p-5 sm:p-6 md:p-8 rounded-2xl shadow-2xl w-[92%] max-w-2xl max-h-[85vh] flex flex-col outline-none mx-auto"
                overlayClassName="fixed inset-0 bg-black/75 backdrop-blur-sm z-[10000] flex items-center justify-center p-4"
                ariaHideApp={false}
            >
                <div className="flex items-center justify-between pb-4 border-b border-gray-200 mb-4">
                    <h3
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                        className="text-lg sm:text-xl font-bold text-gray-900"
                    >
                        Política de privacidad
                    </h3>
                    <button
                        type="button"
                        onClick={() => setPolicyModalOpen(false)}
                        className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-red-500 transition-colors flex items-center justify-center cursor-pointer"
                        aria-label="Cerrar política de privacidad"
                    >
                        <X size={18} strokeWidth={2.5} />
                    </button>
                </div>
                <div className="overflow-y-auto pr-1 text-sm sm:text-base text-gray-600 prose prose-sm max-w-none flex-1">
                    <HtmlContent html={privacyPolicyHtml} />
                </div>
            </ReactModal>
        </>
    );
};

const AdSubscriptionContent = ({
    ad,
    email,
    acceptedPolicy,
    errors,
    saving,
    slideIndex,
    onEmailChange,
    onPolicyChange,
    onSubmit,
    onOpenPolicy,
    onAdClick,
    onFocusChange,
}) => {
    const isOnlyImage = Boolean(ad.only_image);
    const isSubscription = !isOnlyImage && Boolean(ad.is_subscription);
    const buttonText =
        ad.button_text || (isSubscription ? "Suscribirme" : "Ver más");
    const checkboxId = `ad-larbis-privacy-policy-${ad.id || slideIndex}`;

    // Modo 1: Solo imagen a ancho completo del modal (clickeable en toda la imagen si hay URL)
    if (isOnlyImage) {
        const imageElement = (
            <div className="w-full relative bg-gray-100 overflow-hidden group">
                <img
                    src={`/api/ads/media/${ad.image}`}
                    alt={ad.name || "Anuncio"}
                    className="w-full h-auto max-h-[82vh] object-cover block transition-transform duration-700 group-hover:scale-[1.02]"
                />
            </div>
        );

        if (ad.link) {
            return (
                <a
                    href={ad.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full cursor-pointer"
                    aria-label={ad.name || "Abrir enlace del anuncio"}
                >
                    {imageElement}
                </a>
            );
        }

        return imageElement;
    }

    // Modo 2 y 3: Imagen + Contenido (Suscripción o Enlace URL)
    return (
        <div className="flex flex-col md:flex-row w-full">
            {/* Columna Izquierda: Imagen (responsive: panorámica en móvil, cuadrada 1:1 en desktop) */}
            <div className="w-full md:w-1/2 relative bg-gray-100 overflow-hidden group shrink-0">
                <div className="aspect-[16/10] sm:aspect-[16/9] md:aspect-square w-full h-full">
                    <img
                        src={`/api/ads/media/${ad.image}`}
                        alt={ad.name || "Anuncio"}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-black/10 pointer-events-none" />
            </div>

            {/* Columna Derecha: Contenido editable + Suscripción o Botón URL */}
            <div className="w-full md:w-1/2 p-5 sm:p-7 md:p-9 lg:p-11 flex flex-col justify-center items-start text-left bg-white relative">
                <div className="w-full space-y-3 sm:space-y-4">
                    {ad.name && (
                        <h2
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 leading-tight"
                        >
                            {ad.name}
                        </h2>
                    )}

                    {ad.description && (
                        <div className="prose prose-sm sm:prose-base text-gray-600 line-clamp-3 md:line-clamp-5">
                            <HtmlContent html={ad.description} />
                        </div>
                    )}

                    {isSubscription ? (
                        /* Modo Suscripción: input correo + política + solo botón de suscripción (sin URL, sin ícono final) */
                        <form
                            onSubmit={onSubmit}
                            noValidate
                            className="w-full space-y-3 pt-1"
                        >
                            <div>
                                <div className="relative">
                                    <Mail
                                        className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                                        strokeWidth={1.8}
                                    />
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={onEmailChange}
                                        onFocus={() => onFocusChange(true)}
                                        onBlur={() => onFocusChange(false)}
                                        placeholder="Ingresa tu correo electrónico"
                                        disabled={saving}
                                        aria-invalid={Boolean(errors.email)}
                                        className={`w-full text-sm sm:text-base text-gray-800 placeholder-gray-400 py-3 pl-11 pr-4 border rounded-full transition-all focus:outline-none focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed ${
                                            errors.email
                                                ? "border-red-500 focus:ring-red-200 focus:border-red-500"
                                                : "border-gray-300 focus:ring-primary/20 focus:border-primary"
                                        }`}
                                    />
                                </div>
                                {errors.email && (
                                    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1 pl-2">
                                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                        <span>{errors.email}</span>
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor={checkboxId}
                                    className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-600 cursor-pointer select-none"
                                >
                                    <input
                                        id={checkboxId}
                                        type="checkbox"
                                        checked={acceptedPolicy}
                                        onChange={onPolicyChange}
                                        disabled={saving}
                                        className="mt-0.5 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                                    />
                                    <span>
                                        Acepto la{" "}
                                        <button
                                            type="button"
                                            onClick={onOpenPolicy}
                                            className="text-primary font-semibold underline hover:opacity-80 transition-opacity cursor-pointer"
                                        >
                                            política de privacidad
                                        </button>
                                    </span>
                                </label>
                                {errors.policy && (
                                    <p className="mt-1 text-xs text-red-600 flex items-center gap-1 pl-1">
                                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                        <span>{errors.policy}</span>
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-6 rounded-full transition-all duration-300 shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {saving ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Enviando...</span>
                                    </>
                                ) : (
                                    <span>{buttonText}</span>
                                )}
                            </button>
                        </form>
                    ) : (
                        /* Modo Enlace URL: solo botón con texto editable y sin ícono al final */
                        ad.link && (
                            <div className="pt-2 w-full">
                                <button
                                    type="button"
                                    onClick={() => onAdClick(ad.link)}
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="w-full md:w-auto bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-8 rounded-full transition-all duration-300 shadow-md hover:shadow-lg hover:scale-[1.02] flex items-center justify-center cursor-pointer"
                                >
                                    <span>{buttonText}</span>
                                </button>
                            </div>
                        )
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdSubscriptionLarbis;
