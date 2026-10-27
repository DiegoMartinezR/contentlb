import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowUpRight,
    Clock,
    Mail,
    MapPin,
    Phone,
} from "lucide-react";
import Swal from "sweetalert2";

import MessagesRest from "../../../Actions/MessagesRest";
import Global from "../../../Utils/Global";
import TextWithHighlight from "../../../Utils/TextWithHighlight";

// Variantes de animación para framer-motion
const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
            delayChildren: 0.15,
        },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.5,
            ease: [0.22, 1, 0.36, 1],
        },
    },
};

const ContactLarbis = ({ data, generals = [] }) => {
    const messagesRest = new MessagesRest();
    messagesRest.enableNotifications = false;

    // Referencias a los campos del formulario requeridos: nombre, apellidos, telefono, correo y mensaje
    const nameRef = useRef();
    const lastnameRef = useRef();
    const phoneRef = useRef();
    const emailRef = useRef();
    const messageRef = useRef();

    const [sending, setSending] = useState(false);

    const generalsData = generals || [];
    const location =
        generalsData.find((item) => item.correlative === "location")
            ?.description || "-12.08572604235328,-76.99121088594794";
    const address =
        generalsData.find((item) => item.correlative === "address")
            ?.description || "Av. Conquistadores 945, San Isidro, Lima";
    const emailContact =
        generalsData.find((item) => item.correlative === "email_contact")
            ?.description || "info@larbis.pe";
    const phoneContact =
        generalsData.find((item) => item.correlative === "phone_contact")
            ?.description || "+51 987 654 321";
    const scheduleGeneral =
        generalsData.find((item) => item.correlative === "schedule")
            ?.description || "";

    const mapSrcWithLocation = `https://www.google.com/maps?q=${location}&z=16&output=embed&embed=true`;

    const clearForm = () => {
        if (nameRef.current) nameRef.current.value = "";
        if (lastnameRef.current) lastnameRef.current.value = "";
        if (phoneRef.current) phoneRef.current.value = "";
        if (emailRef.current) emailRef.current.value = "";
        if (messageRef.current) messageRef.current.value = "";
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (sending) return;
        setSending(true);

        const nameVal = nameRef.current?.value ? nameRef.current.value.trim() : "";
        const lastnameVal = lastnameRef.current?.value ? lastnameRef.current.value.trim() : "";
        const fullName = `${nameVal} ${lastnameVal}`.trim();
        const emailVal = emailRef.current?.value ? emailRef.current.value.trim() : "";
        const phoneVal = phoneRef.current?.value ? phoneRef.current.value.trim() : "";
        const msgVal = messageRef.current?.value ? messageRef.current.value.trim() : "";

        const request = {
            name: fullName,
            email: emailVal,
            phone: phoneVal,
            subject: "Contacto desde sitio web LarBis",
            description: msgVal,
        };

        try {
            const result = await messagesRest.save(request);
            setSending(false);

            if (!result) {
                Swal.fire({
                    icon: "error",
                    title: "Error al enviar",
                    text: "Hubo un problema al procesar tu solicitud. Por favor intenta de nuevo.",
                    confirmButtonColor: "#A47D44",
                    confirmButtonText: "Entendido",
                });
                return;
            }

            Swal.fire({
                icon: "success",
                title: "¡Mensaje enviado con éxito!",
                text: "Gracias por contactarnos. Un especialista de LarBis se comunicará contigo a la brevedad.",
                confirmButtonColor: "#A47D44",
                confirmButtonText: "Aceptar",
                timer: 3500,
            });

            // Integración opcional con MundoWeb Leads CRM
            const mundowebApiKey = generalsData.find(
                (item) => item.correlative === "mundoweb_leads_api_key",
            )?.description;
            if (mundowebApiKey && mundowebApiKey.trim() !== "") {
                try {
                    await fetch("https://crm.mundoweb.pe/free/leads", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${mundowebApiKey}`,
                        },
                        body: JSON.stringify({
                            contact_name: request.name,
                            contact_phone: request.phone,
                            contact_email: request.email,
                            message: request.description,
                            origin: `Página Web ${Global.APP_NAME || "LarBis"}`,
                            triggered_by: "Formulario de Contacto LarBis",
                        }),
                    });
                } catch (error) {}
            }

            if (data?.redirect) {
                setTimeout(() => {
                    window.location.href = data.redirect;
                }, 2500);
            } else if (result.redirect) {
                setTimeout(() => {
                    window.location.href = result.redirect;
                }, 2500);
            }

            clearForm();
        } catch (error) {
            setSending(false);
            Swal.fire({
                icon: "error",
                title: "Error inesperado",
                text: "Ocurrió un error al enviar el mensaje. Intenta nuevamente.",
                confirmButtonColor: "#A47D44",
                confirmButtonText: "Aceptar",
            });
        }
    };

    // Parsear múltiples teléfonos si vienen separados por coma
    const phoneList = phoneContact.split(",").map((p) => p.trim()).filter(Boolean);
    // Parsear múltiples correos si vienen separados por coma
    const emailList = emailContact.split(",").map((e) => e.trim()).filter(Boolean);

    return (
        <section
            id={data?.element_id || "contact-larbis"}
            className={` bg-white text-neutral-900 pt-28 sm:pt-36 md:pt-40 lg:pt-44 pb-16 sm:pb-20 md:pb-24 ${data?.class_section || ""}`}
            style={{
                fontFamily:
                    "'Epilogue', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            }}
        >
            <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Título Principal */}
                <motion.div
                    initial={{ opacity: 0, y: -15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="mb-8 sm:mb-12 text-left"
                >
                    <h1
                        className={`text-4xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-neutral-900 ${data?.class_title || ""}`}
                    >
                        <TextWithHighlight
                            text={data?.title || "Contáctanos"}
                            className="font-extrabold"
                            color="text-primary"
                        />
                    </h1>
                    <p
                        className={`mt-3 text-base sm:text-lg text-neutral-600 max-w-2xl ${data?.class_description || ""}`}
                    >
                        {data?.description ||
                            "Déjanos tus datos y un asesor especializado de LarBis se comunicará contigo para brindarte la mejor atención."}
                    </p>
                </motion.div>

                {/* Grid Superior: Formulario (Izquierda) + Mapa Interactivo (Derecha) */}
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-80px" }}
                    variants={containerVariants}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch"
                >
                    {/* COLUMNA IZQUIERDA: Formulario con tarjeta de fondo suave */}
                    <motion.div
                        variants={itemVariants}
                        className={`lg:col-span-7 xl:col-span-7 bg-[#F8F9FA] rounded-[24px] sm:rounded-[32px] p-6 sm:p-8 md:p-10 lg:p-12 border border-[#ECEEF1] shadow-xs flex flex-col justify-between ${data?.class_form_container || ""}`}
                    >
                        <form onSubmit={onSubmit} className="space-y-5 sm:space-y-6">
                            {/* Fila 1: Nombres y Apellidos */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                                <div>
                                    <label className="block text-sm font-semibold text-neutral-800 mb-2">
                                        Nombres
                                    </label>
                                    <input
                                        ref={nameRef}
                                        type="text"
                                        required
                                        placeholder="Ingresa tus nombres"
                                        className="w-full bg-[#ECEEF2] text-neutral-900 placeholder-neutral-400 text-sm sm:text-base rounded-xl px-4 py-3 sm:py-3.5 border border-[#ECEEF2] focus:bg-white focus:border-neutral-300 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 transition-colors duration-150"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-neutral-800 mb-2">
                                        Apellidos
                                    </label>
                                    <input
                                        ref={lastnameRef}
                                        type="text"
                                        required
                                        placeholder="Ingresa tus apellidos"
                                        className="w-full bg-[#ECEEF2] text-neutral-900 placeholder-neutral-400 text-sm sm:text-base rounded-xl px-4 py-3 sm:py-3.5 border border-[#ECEEF2] focus:bg-white focus:border-neutral-300 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 transition-colors duration-150"
                                    />
                                </div>
                            </div>

                            {/* Fila 2: Teléfono y Correo Electrónico */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                                <div>
                                    <label className="block text-sm font-semibold text-neutral-800 mb-2">
                                        Teléfono
                                    </label>
                                    <input
                                        ref={phoneRef}
                                        type="tel"
                                        required
                                        placeholder="+51 987 654 321"
                                        className="w-full bg-[#ECEEF2] text-neutral-900 placeholder-neutral-400 text-sm sm:text-base rounded-xl px-4 py-3 sm:py-3.5 border border-[#ECEEF2] focus:bg-white focus:border-neutral-300 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 transition-colors duration-150"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-neutral-800 mb-2">
                                        Correo electrónico
                                    </label>
                                    <input
                                        ref={emailRef}
                                        type="email"
                                        required
                                        placeholder="tu@correo.com"
                                        className="w-full bg-[#ECEEF2] text-neutral-900 placeholder-neutral-400 text-sm sm:text-base rounded-xl px-4 py-3 sm:py-3.5 border border-[#ECEEF2] focus:bg-white focus:border-neutral-300 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 transition-colors duration-150"
                                    />
                                </div>
                            </div>

                            {/* Fila 3: Mensaje */}
                            <div>
                                <label className="block text-sm font-semibold text-neutral-800 mb-2">
                                    Mensaje
                                </label>
                                <textarea
                                    ref={messageRef}
                                    rows={5}
                                    required
                                    placeholder="¿En qué podemos ayudarte? Cuéntanos los detalles de tu consulta..."
                                    className="w-full bg-[#ECEEF2] text-neutral-900 placeholder-neutral-400 text-sm sm:text-base rounded-xl p-4 border border-[#ECEEF2] focus:bg-white focus:border-neutral-300 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 transition-colors duration-150 resize-none"
                                />
                            </div>

                            {/* Botón de Enviar (Estilo pill negro con botón circular de flecha independiente) */}
                            <div className="pt-2 flex items-center gap-2">
                                <button
                                    type="submit"
                                    disabled={sending}
                                    className="inline-flex items-center justify-center bg-neutral-950 text-white font-semibold text-sm sm:text-base px-7 py-3.5 rounded-full hover:bg-primary active:scale-[0.98] transition-all duration-300 shadow-sm disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    <AnimatePresence mode="wait">
                                        {sending ? (
                                            <span className="flex items-center gap-2">
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                Enviando...
                                            </span>
                                        ) : (
                                            <span>Enviar Mensaje</span>
                                        )}
                                    </AnimatePresence>
                                </button>
                                <button
                                    type="submit"
                                    disabled={sending}
                                    aria-label="Enviar formulario"
                                    className="w-12 h-12 rounded-full bg-neutral-950 text-white flex items-center justify-center hover:bg-primary hover:rotate-45 active:scale-95 transition-all duration-300 shadow-sm shrink-0 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    <ArrowUpRight size={20} />
                                </button>
                            </div>
                        </form>
                    </motion.div>

                    {/* COLUMNA DERECHA: Mapa interactivo adaptado exactamente al tamaño de la imagen del diseño */}
                    <motion.div
                        variants={itemVariants}
                        className="lg:col-span-5 xl:col-span-5 h-[480px] sm:h-[540px] lg:h-auto min-h-full rounded-[24px] sm:rounded-[32px] overflow-hidden relative shadow-xs border border-gray-150 flex flex-col bg-neutral-100"
                    >
                        {/* Badge superior derecho con estilo píldora frosted glass */}
                        <div className="absolute top-5 right-5 z-10 px-4 py-2 rounded-full bg-neutral-950/80 backdrop-blur-md text-white text-xs font-semibold tracking-wide border border-white/20 shadow-lg flex items-center gap-2 select-none pointer-events-none">
                            <MapPin size={14} className="text-primary" />
                            <span>Showroom LarBis</span>
                        </div>

                        {/* Indicador de dirección en la esquina inferior */}
                        <div className="absolute bottom-5 left-5 right-5 z-10 p-3 sm:p-4 rounded-2xl bg-white/90 backdrop-blur-md border border-white/80 shadow-md flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <MapPin size={18} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs text-neutral-500 font-medium leading-none mb-1">
                                    Nuestra Ubicación
                                </p>
                                <p className="text-xs sm:text-sm font-bold text-neutral-900 truncate">
                                    {address}
                                </p>
                            </div>
                        </div>

                        {/* Iframe del Mapa Interactivo de Google Maps */}
                        <iframe
                            title="Ubicación LarBis"
                            src={mapSrcWithLocation}
                            className="w-full h-full min-h-[440px] lg:min-h-full border-0 absolute inset-0"
                            allowFullScreen=""
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                        />
                    </motion.div>
                </motion.div>

                {/* FILA INFERIOR: 3 Columnas de Contacto en español */}
                <motion.div
                    initial={{ opacity: 0, y: 25 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.6, delay: 0.15 }}
                    className="mt-16 sm:mt-20 md:mt-24 grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12 text-center"
                >
                    {/* Columna 1: Llamadas y WhatsApp */}
                    <div className="flex flex-col items-center group">
                        <div className="w-14 h-14 rounded-full bg-[#F4F5F7] text-neutral-900 flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-white group-hover:scale-105 transition-all duration-300 shadow-xs shrink-0">
                            <Phone size={24} strokeWidth={1.8} />
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-neutral-900 mb-2">
                            Llamadas y WhatsApp
                        </h3>
                        <div className="space-y-1 text-sm sm:text-base text-neutral-600">
                            {phoneList.length > 0 ? (
                                phoneList.map((ph, idx) => (
                                    <a
                                        key={idx}
                                        href={`https://wa.me/${ph.replace(/\D/g, "")}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block hover:text-primary transition-colors"
                                    >
                                        {ph}
                                    </a>
                                ))
                            ) : (
                                <>
                                    <a
                                        href="https://wa.me/51987654321"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block hover:text-primary transition-colors"
                                    >
                                        +51 987 654 321
                                    </a>
                                    <a
                                        href="https://wa.me/51912345678"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block hover:text-primary transition-colors"
                                    >
                                        +51 912 345 678
                                    </a>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Columna 2: Horario de Atención */}
                    <div className="flex flex-col items-center group">
                        <div className="w-14 h-14 rounded-full bg-[#F4F5F7] text-neutral-900 flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-white group-hover:scale-105 transition-all duration-300 shadow-xs shrink-0">
                            <Clock size={24} strokeWidth={1.8} />
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-neutral-900 mb-2">
                            Horario de Atención
                        </h3>
                        <div className="space-y-1 text-sm sm:text-base text-neutral-600">
                            {scheduleGeneral ? (
                                <p className="whitespace-pre-line">{scheduleGeneral}</p>
                            ) : (
                                <>
                                    <p>Lunes a Viernes: 8:30 am - 6:00 pm</p>
                                    <p className="text-neutral-500">Sábados: 9:00 am - 1:00 pm</p>
                                    <p className="text-neutral-400 text-xs">Domingos y feriados: Cerrado</p>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Columna 3: Escríbenos */}
                    <div className="flex flex-col items-center group">
                        <div className="w-14 h-14 rounded-full bg-[#F4F5F7] text-neutral-900 flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-white group-hover:scale-105 transition-all duration-300 shadow-xs shrink-0">
                            <Mail size={24} strokeWidth={1.8} />
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-neutral-900 mb-2">
                            Escríbenos
                        </h3>
                        <div className="space-y-1 text-sm sm:text-base text-neutral-600">
                            {emailList.length > 0 ? (
                                emailList.map((em, idx) => (
                                    <a
                                        key={idx}
                                        href={`mailto:${em}`}
                                        className="block hover:text-primary transition-colors truncate max-w-full"
                                    >
                                        {em}
                                    </a>
                                ))
                            ) : (
                                <>
                                    <a
                                        href="mailto:info@larbis.pe"
                                        className="block hover:text-primary transition-colors"
                                    >
                                        info@larbis.pe
                                    </a>
                                    <a
                                        href="mailto:contacto@larbis.pe"
                                        className="block hover:text-primary transition-colors"
                                    >
                                        contacto@larbis.pe
                                    </a>
                                </>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
};

export default ContactLarbis;
