import { Fetch } from "sode-extend-react";
import { toast } from "sonner";

/**
 * Inicia la transacción en Powerpay y redirige al usuario a la pasarela de evaluación de cuotas
 * @param {Object} paymentData 
 * @returns {Promise<Object>}
 */
export const processPowerpayPayment = async (paymentData) => {
    try {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const pathname = typeof window !== 'undefined' ? window.location.pathname : '/cart';
        const callbackUrl = `${origin}${pathname}?gateway=powerpay`;

        const payload = {
            ...paymentData,
            callback_url: paymentData.callback_url || callbackUrl,
        };

        const res = await Fetch('/api/powerpay/create-transaction', {
            method: 'POST',
            body: JSON.stringify(payload),
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });

        if (!res || !res.status) {
            const errorMsg = res?.message || 'Error al conectar con la pasarela Powerpay.';
            toast.error('No se pudo iniciar Powerpay', {
                description: errorMsg,
                duration: 5000,
            });
            throw new Error(errorMsg);
        }

        if (res.redirection_url) {
            toast.info('Redirigiendo a Powerpay...', {
                description: 'Por favor complete la selección de cuotas en la pasarela segura.',
                duration: 3000,
            });

            // Redireccionar al usuario final al onboarding de Powerpay
            setTimeout(() => {
                window.location.href = res.redirection_url;
            }, 600);

            return res;
        } else {
            throw new Error('Powerpay no retornó la URL de redirección.');
        }

    } catch (error) {
        console.error('❌ Error en processPowerpayPayment:', error);
        throw error;
    }
};

/**
 * Consulta el estado de una orden de Powerpay
 * @param {string} code 
 * @returns {Promise<Object>}
 */
export const checkPowerpayStatus = async (code) => {
    try {
        const res = await Fetch(`/api/powerpay/status/${code}`, {
            method: 'GET'
        });
        return res;
    } catch (error) {
        console.error('❌ Error al consultar estado de Powerpay:', error);
        return { status: false, message: error.message };
    }
};
