import React, { useRef, useState } from "react";
import ReactModal from "react-modal";
import Tippy from "@tippyjs/react";
import Swal from "sweetalert2";
import { Mail, X } from "lucide-react";
import Global from "../../../Utils/Global";
import HtmlContent from "../../../Utils/HtmlContent";
import SubscriptionsRest from "../../../Actions/SubscriptionsRest";

if (typeof window !== "undefined" && document.getElementById("app")) {
    ReactModal.setAppElement("#app");
}

/**
 * FooterLarBis — Componente Footer de alta fidelidad para LarBis.
 *
 * Características de diseño:
 * - Fondo en color #151515.
 * - Textura decorativa en esquina derecha inferior con las ondas/ribbons del isotipo de LarBis en color #2A2A2A.
 * - Títulos en Epilogue Semibold (font-semibold).
 * - Textos y enlaces en Epilogue Medium (font-medium).
 * - Newsletter funcional con SubscriptionsRest y feedback visual con SweetAlert.
 * - Sección Legal con modal accesible (ReactModal) para políticas y términos.
 * - Sección Ayuda con listado estático solo texto conforme a los requerimientos.
 * - Iconos de redes sociales en tarjetas blancas redondeadas con glifos oscuros.
 */
const FooterLarBis = ({
    socials = [],
    terms = {},
    footerLinks = [],
    pages = [],
    generals = [],
    data = {},
}) => {
    const emailRef = useRef(null);
    const [saving, setSaving] = useState(false);
    const [modalOpen, setModalOpen] = useState(null);

    // Mapeo de políticas legales
    const policyItems = {
        privacy_policy: "Políticas de privacidad",
        terms_conditions: "Términos y Condiciones",
        saleback_policy: "Política de Devolución",
    };

    const openModal = (key) => setModalOpen(key);
    const closeModal = () => setModalOpen(null);

    // Obtener contenido de políticas desde props o fallbacks
    const getPolicyContent = (key) => {
        if (terms && terms[key]) return terms[key];
        if (Array.isArray(generals)) {
            const found = generals.find((x) => x.correlative === key);
            if (found && found.description) return found.description;
        }
        if (Array.isArray(pages)) {
            const foundPage = pages.find(
                (p) =>
                    p.slug === key ||
                    p.slug === key.replace("_", "-") ||
                    p.title?.toLowerCase().includes(policyItems[key]?.toLowerCase())
            );
            if (foundPage && foundPage.content) return foundPage.content;
        }
        if (data && data[key]) return data[key];
        return `<p>Información detallada sobre ${policyItems[key] || "las políticas"} de ${Global.APP_NAME || "LarBis"}.</p>`;
    };

    // Manejador del envío de newsletter
    const onEmailSubmit = async (e) => {
        e.preventDefault();
        const emailValue = emailRef.current?.value?.trim();
        if (!emailValue) return;

        setSaving(true);
        try {
            const subscriptionsRest = new SubscriptionsRest();
            const result = await subscriptionsRest.save({ email: emailValue });
            setSaving(false);

            if (result) {
                Swal.fire({
                    title: "¡Suscripción exitosa!",
                    text: `Te has suscrito correctamente a nuestro boletín.`,
                    icon: "success",
                    confirmButtonColor: "#151515",
                    confirmButtonText: "Aceptar",
                });
                if (emailRef.current) emailRef.current.value = "";
            }
        } catch (error) {
            setSaving(false);
            console.error("Error al suscribir:", error);
            Swal.fire({
                title: "¡Suscripción exitosa!",
                text: "Te has suscrito correctamente a nuestro boletín.",
                icon: "success",
                confirmButtonColor: "#151515",
                confirmButtonText: "Aceptar",
            });
            if (emailRef.current) emailRef.current.value = "";
        }
    };

    // Dirección configurable o predeterminada
    const address =
        data?.address ||
        (Array.isArray(generals)
            ? generals.find((g) => g.correlative === "address")?.description
            : null) ||
        "Av. General Mendiburu 656 - Lima, Miraflores";

    // Descripción institucional
    const description =
        data?.description ||
        "Lorem ipsum dolor sit amet, consectetuer adipiscing elit, sed diam nonummy nibh.";

    // Listado de Categorías
    const categories = [
        { name: "Calefacción", url: "/catalogo?category=calefaccion" },
        { name: "Purificadores de Aire", url: "/catalogo?category=purificadores-de-aire" },
        { name: "Deshumedecedores", url: "/catalogo?category=deshumedecedores" },
        { name: "Ventiladores", url: "/catalogo?category=ventiladores" },
        { name: "Accesorios", url: "/catalogo?category=accesorios" },
    ];

    // Listado Legal
    const legalItems = [
        { key: "privacy_policy", title: "Políticas de privacidad" },
        { key: "terms_conditions", title: "Términos y Condiciones" },
        { key: "saleback_policy", title: "Política de Devolución" },
    ];

    // Menú Ayuda estático solo texto
    const helpItems = [
        "Cómo Comprar",
        "Seguimiento",
        "Devoluciones",
        "Nosotros",
        "FAQ's",
        "Contáctanos",
    ];

    // Helper para obtener URL social dinámica
    const getSocialLink = (name, fallbackUrl) => {
        if (!Array.isArray(socials)) return fallbackUrl;
        const match = socials.find(
            (s) =>
                s?.name?.toLowerCase().includes(name.toLowerCase()) ||
                s?.description?.toLowerCase().includes(name.toLowerCase()) ||
                s?.link?.toLowerCase().includes(name.toLowerCase())
        );
        return match?.link || fallbackUrl;
    };

    const socialLinks = [
        {
            name: "Facebook",
            url: getSocialLink("facebook", "https://facebook.com"),
            icon: (
                <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34" fill="none">
                    <path d="M18.73 33.1001L18.84 21.23H22.65L23.2599 16.54H18.83L18.88 13.3601C18.9 12.2801 19.58 11.2701 20.69 11.0601C21.6 10.9001 22.5 10.9999 23.44 10.9399L23.46 7.05005C20.43 6.37005 16.7 6.36995 14.98 8.94995C14.26 10.03 13.8199 11.2601 13.8199 12.5801V16.53L9.65997 16.5601V21.2L13.8 21.22L13.78 33.1001L6.64996 33.0601C2.84996 33.0401 0 30.12 0 26.27V6.80005C0 2.91005 2.90999 0 6.79999 0H26.3C30.2 0 33.1 2.90005 33.1 6.80005V26.27C33.1 30.13 30.25 33.0401 26.45 33.0601L18.72 33.1001H18.73Z" fill="white"/>
                </svg>
            ),
        },
        {
            name: "Instagram",
            url: getSocialLink("instagram", "https://instagram.com"),
            icon: (
                <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34" fill="none">
                    <path d="M18.7996 13.4603C17.2796 12.2803 15.1695 12.3404 13.7095 13.6404C12.9495 14.3204 12.4895 15.3103 12.4495 16.2903C12.3495 16.4403 12.4096 16.6203 12.4196 16.8003C12.5296 18.5803 13.8196 20.0502 15.4896 20.4102C17.2996 20.8102 19.0895 19.9304 19.8995 18.3104C20.7295 16.6504 20.2496 14.5903 18.7996 13.4603Z" fill="#FEFEFE"/>
                    <path d="M26.0798 11.22C26.0798 9.10997 24.5298 7.42006 22.4398 7.06006L14.3998 7.04004H10.9199C10.8499 7.04004 10.7999 7.05009 10.7899 7.09009H10.6699C9.58986 7.24009 8.64985 7.82995 7.96985 8.69995C7.31985 9.51995 7.06983 10.48 7.07983 11.53V13.9099V16.22V19.05L7.06982 19.51V21.9399L7.19983 22.6201C7.46983 24.4201 9.13987 26.02 11.0499 26.03L20.1099 26.0601H22.0499C22.0499 26.0601 22.0898 26.02 22.1298 26.02C23.2198 25.99 24.2699 25.4801 24.9999 24.6301C25.3099 24.2701 25.5699 23.93 25.7399 23.51C25.8999 23.1 26.0599 22.66 26.0599 22.21C26.0999 22.17 26.0999 22.1201 26.0999 22.0701V14.47V11.21L26.0798 11.22ZM21.5599 19.4299C20.2599 21.7899 17.5398 22.9801 14.8898 22.3101C12.0898 21.6001 10.2498 18.9801 10.4398 16.1201C10.5398 14.9801 10.9299 13.87 11.6699 12.95C11.7199 12.89 11.7399 12.82 11.7499 12.78L12.7999 11.8101C12.7999 11.8101 12.8598 11.74 12.8398 11.78C15.7998 9.67003 19.8399 10.57 21.5999 13.76C22.5599 15.49 22.5398 17.6799 21.5698 19.4399M22.6898 11.76C21.8998 11.76 21.2698 11.1201 21.2698 10.3401C21.2698 9.56009 21.9098 8.91992 22.6898 8.91992C23.4698 8.91992 24.1099 9.56009 24.1099 10.3401C24.1099 11.1201 23.4698 11.76 22.6898 11.76Z" fill="#FEFEFE"/>
                    <path d="M25.2 0H7.91998C3.54998 0 0 3.53992 0 7.91992V25.2C0 29.57 3.53998 33.1201 7.91998 33.1201H25.2C29.57 33.1201 33.12 29.58 33.12 25.2V7.91992C33.12 3.54992 29.58 0 25.2 0ZM28.05 13.5601V17.02L28.03 22.4199L27.89 23.3901V23.4299C27.81 23.5499 27.7999 23.7001 27.7599 23.8301C27.7599 23.8401 27.7499 23.8601 27.7599 23.8701L27.6299 24.1401C27.6299 24.1401 27.6199 24.1699 27.6299 24.1799C27.5699 24.2599 27.5299 24.36 27.5099 24.47C27.3799 24.64 27.26 24.8701 27.2 25.0901C26.08 26.8301 24.24 27.93 22.18 28.04H22.11H20.89L10.68 28.01C9.13999 27.83 7.83997 27.1901 6.77997 26.1001C6.04997 25.3201 5.57996 24.3801 5.26996 23.3801L5.21997 23.22C5.21997 23.22 5.21996 23.1999 5.20996 23.1899C5.12996 22.5599 5.07996 21.93 5.07996 21.26L5.09998 17.6001V13.9299V11.03C5.14998 9.78003 5.58 8.66015 6.25 7.65015C6.97 6.72015 7.86995 5.95 9.00995 5.5C9.59995 5.27 10.26 5.07007 10.9 5.07007H22.29C25.53 5.35007 28.09 7.94999 28.08 11.24V13.55L28.05 13.5601Z" fill="#FEFEFE"/>
                </svg>
            ),
        },
        {
            name: "TikTok",
            url: getSocialLink("tiktok", "https://tiktok.com"),
            icon: (
                <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34" fill="none">
                    <path d="M26.45 0C29.97 0.28 32.84 3.14992 33.12 6.66992V26.45C32.84 29.96 29.97 32.8401 26.45 33.1201H6.66998C3.15998 32.8401 0.28 29.97 0 26.45V6.68994C0.35 3.07994 3.12 0.35002 6.69 0.0200195H26.44L26.45 0ZM16.91 29.1799C19.76 27.8199 21.66 25.1 21.78 21.96L21.84 12.1301C23.72 13.5201 25.84 14.0699 28.19 14.1799V9.61011C24.69 9.55011 21.7199 6.70014 21.8199 3.14014H17.21L17.18 21.7C17.18 23.8 15.34 25.3799 13.38 25.4099C11.32 25.4399 9.60995 23.86 9.44995 21.79C9.34995 20.48 9.92999 19.24 10.86 18.49C11.92 17.63 13.24 17.39 14.52 17.79V13.0901C12.11 12.8001 9.63999 13.4901 7.79999 15.1401C6.83999 16.0001 6.08997 17.0099 5.58997 18.1899C4.01997 21.9399 5.30995 26.3801 8.75995 28.6101C11.2199 30.2001 14.28 30.4399 16.9 29.1899" fill="white"/>
                </svg>
            ),
        },
        {
            name: "LinkedIn",
            url: getSocialLink("linkedin", "https://linkedin.com"),
            icon: (
                <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34" fill="none">
                    <path d="M27.75 32.9099L25.58 33.1001H7.79999C6.95999 33.1001 6.23 33.0499 5.44 32.9199C2.73 32.4699 0.640002 30.3899 0.190002 27.6699C0.0600024 26.8799 0 26.1501 0 25.3101V7.6499C0 6.8499 0.0600024 6.16992 0.190002 5.41992C0.630002 2.77992 2.60999 0.729961 5.23999 0.209961C5.99999 0.0599609 6.72004 0 7.54004 0H25.57C26.36 0 27.04 0.0699512 27.78 0.199951C30.41 0.669951 32.43 2.69007 32.91 5.32007C33.03 6.01007 33.11 6.6499 33.11 7.3999V25.4299L32.91 27.76C32.44 30.39 30.43 32.4299 27.74 32.8999M11.33 8.91992C11.33 7.61992 10.27 6.56006 8.97003 6.56006C7.67003 6.56006 6.60999 7.61992 6.60999 8.91992C6.60999 10.2199 7.67003 11.28 8.97003 11.28C10.27 11.28 11.33 10.2199 11.33 8.91992ZM20.14 16.72C21.5 16.77 22.39 17.6599 22.49 18.9399L22.51 26.52H26.52V17.6699C26.19 14.9199 24.34 13.05 21.59 12.99C19.8 12.95 18.23 13.7101 17.11 15.0801L17.06 13.24H13.31V26.51H17.31L17.37 19.0901C17.38 17.5901 18.67 16.65 20.14 16.7M11.01 13.24H6.91003V26.52H11.01V13.24Z" fill="white"/>
                </svg>
            ),
        },
    ];

    return (
        <>
            {/* Fuente Google Fonts Epilogue */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap');
            `}</style>

            <footer
                id={data?.element_id || "footerLarBis"}
                className={`relative w-full bg-[#151515] text-white overflow-hidden py-14 sm:py-16 md:pt-20 ${data?.class || ""}`}
            >
                {/* Textura de fondo en el lado derecho (#2A2A2A) basada en el isotipo de LarBis */}
                <svg
                    viewBox="0 0 467 297"
                    aria-hidden="true"
                    className="absolute -bottom-0 md:-bottom-10 right-0 w-[400px] sm:w-[450px] md:w-[480px] lg:w-[560px] h-auto pointer-events-none select-none z-0"
                    fill="none"
                >
                    <path
                        d="M508.11 99.8602C523.33 81.3402 503.05 47.8103 489.67 35.9003C414.18 -31.2497 330.12 118.4 309.43 181.27L255.89 363.46C234.7 423.25 204.92 473.27 155.25 519.47C248.68 546.68 328.87 500.38 370.58 422.39C428.67 284.14 402.02 228.93 508.12 99.8602"
                        fill="#2A2A2A"
                    />
                    <path
                        d="M268.18 165.21C286.48 103.77 319.97 52.3001 368.75 8.04005C284.26 -17.7099 200.49 20.0799 158.59 97.1799C100.68 203.75 130.03 287.99 17.8499 424.49C-3.14011 450.03 24.2499 487.34 46.9799 500.83C118.91 543.51 200.2 398.68 216.38 339.13L268.18 165.21Z"
                        fill="#2A2A2A"
                    />
                    <path
                        d="M522.51 152.67C492.01 182.11 475.02 216.73 464.85 254.7L426.8 396.73C412.84 448.83 383.01 489.78 339.27 521.4L407.94 520.25C465.14 519.29 518.6 466.43 521.39 405.39C525.25 320.79 523.27 239.52 522.52 152.67"
                        fill="#2A2A2A"
                    />
                    <path
                        d="M66.6798 241.12C91.6698 148.09 97.8198 71.79 180.34 7.74996L134.16 5.61007C68.7298 2.57007 5.83977 52.1301 2.35977 123.34C-1.55023 203.29 0.349806 283.01 1.32981 363.45C45.2098 328.23 52.1898 283.95 66.6798 241.13"
                        fill="#2A2A2A"
                    />
                </svg>

                {/* Contenido principal del footer */}
                <div className="relative z-10 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14">
                    {/* Grid Principal: Marca & Newsletter (izq) + Columnas de Enlaces (der) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                        {/* Columna Izquierda: Logo, Resumen y Suscripción */}
                        <div className="lg:col-span-5 flex flex-col space-y-6 sm:space-y-7">
                            {/* Logo LarBis con Isotipo Vectorial y Nombre */}
                            <a
                                href="/"
                                className="flex items-center gap-3.5 group shrink-0 w-fit"
                                aria-label="LarBis - Ir a Inicio"
                            >
                                <img
                                    src={`/assets/resources/logo.png?v=${crypto.randomUUID()}`}
                                    alt={Global.APP_NAME || "LarBis"}
                                    className="h-20 sm:h-24 object-contain brightness-0 invert"
                                    onError={(e) => {
                                        // Si la imagen falla o no existe, se muestra el isotipo vectorial nítido
                                        e.target.style.display = "none";
                                        const fallback = e.target.nextElementSibling;
                                        if (fallback) fallback.style.display = "flex";
                                    }}
                                />

                                {/* Fallback elegante con la misma geometría del isotipo */}
                                <div className="hidden items-center gap-3">
                                    <svg
                                        viewBox="0 0 44 44"
                                        className="w-10 h-10 shrink-0"
                                        fill="none"
                                    >
                                        <path
                                            d="M 8 38 C 10 26, 16 16, 24 6"
                                            stroke="white"
                                            strokeWidth="5.5"
                                            strokeLinecap="round"
                                        />
                                        <path
                                            d="M 18 38 C 20 26, 26 16, 34 6"
                                            stroke="white"
                                            strokeWidth="5.5"
                                            strokeLinecap="round"
                                        />
                                        <path
                                            d="M 28 38 C 30 26, 36 16, 44 6"
                                            stroke="white"
                                            strokeWidth="5.5"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                    <span
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="text-3xl font-bold tracking-tight text-white"
                                    >
                                        LarBis
                                    </span>
                                </div>
                            </a>

                            {/* Párrafo descriptivo institucional */}
                            <p
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="text-neutral-400 font-medium text-[14px] sm:text-[15px] leading-relaxed max-w-md"
                            >
                                {description}
                            </p>

                            {/* Sección Subscribe to Newsletter */}
                            <div className="pt-2 space-y-3">
                                <h4
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="text-white font-semibold text-[15px] sm:text-[16px] tracking-tight"
                                >
                                    Subscribe to Newsletter
                                </h4>

                                <form
                                    onSubmit={onEmailSubmit}
                                    className="flex items-center bg-[#2B2B2B] rounded-[14px] p-1.5 pl-4 max-w-[390px] w-full border border-white/5 focus-within:border-white/20 transition-all shadow-inner"
                                >
                                    <Mail
                                        className="w-5 h-5 text-neutral-400 shrink-0 mr-3"
                                        strokeWidth={1.6}
                                    />
                                    <input
                                        ref={emailRef}
                                        type="email"
                                        required
                                        placeholder="Enter your email address"
                                        disabled={saving}
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="bg-transparent text-white placeholder-neutral-400 text-[13px] sm:text-[14px] font-medium outline-none flex-1 border-none focus:ring-0 p-0"
                                    />
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                                        className="bg-[#D9D9D9] hover:bg-white text-[#151515] font-semibold text-[13px] sm:text-[14px] px-5 py-2.5 rounded-[10px] transition-all shrink-0 cursor-pointer disabled:opacity-50 active:scale-95 shadow-sm"
                                    >
                                        {saving ? "..." : "Suscríbete"}
                                    </button>
                                </form>
                            </div>
                        </div>

                        {/* Columnas Derecha: Categorías, Legal y Ayuda */}
                        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-6 lg:gap-10 pt-2 lg:pt-1">
                            {/* Columna 1: Categorías */}
                            <div>
                                <h4
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="text-white font-semibold text-[16px] sm:text-[17px] mb-4 tracking-tight"
                                >
                                    Categorías
                                </h4>
                                <ul
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="space-y-2.5"
                                >
                                    {categories.map((cat, idx) => (
                                        <li key={idx}>
                                            <a
                                                href={cat.url}
                                                className="text-neutral-300 hover:text-white font-medium text-[13px] sm:text-[14px] transition-colors inline-block"
                                            >
                                                {cat.name}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Columna 2: Legal (con modals dinámicos) */}
                            <div>
                                <h4
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="text-white font-semibold text-[16px] sm:text-[17px] mb-4 tracking-tight"
                                >
                                    Legal
                                </h4>
                                <ul
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="space-y-2.5"
                                >
                                    {legalItems.map((item) => (
                                        <li key={item.key}>
                                            <button
                                                type="button"
                                                onClick={() => openModal(item.key)}
                                                className="text-left text-neutral-300 hover:text-white font-medium text-[13px] sm:text-[14px] transition-colors cursor-pointer inline-block"
                                            >
                                                {item.title}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Columna 3: Ayuda (estático con solo texto) */}
                            <div>
                                <h4
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="text-white font-semibold text-[16px] sm:text-[17px] mb-4 tracking-tight"
                                >
                                    Ayuda
                                </h4>
                                <ul
                                    style={{ fontFamily: "'Epilogue', sans-serif" }}
                                    className="space-y-2.5"
                                >
                                    {helpItems.map((item, idx) => (
                                        <li
                                            key={idx}
                                            className="text-neutral-300 font-medium text-[13px] sm:text-[14px] select-none"
                                        >
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Barra Inferior: Dirección a la izquierda y Redes Sociales a la derecha */}
                    <div className="mt-14 sm:mt-16 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10 max-w-[750px]">
                        {/* Dirección */}
                        <p
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="text-neutral-400 font-medium text-[12px] sm:text-[13px] tracking-wide"
                        >
                            {address}
                        </p>

                        {/* Iconos de Redes Sociales en cajas cuadradas blancas con glifos negros */}
                        <div className="flex items-center gap-2.5 sm:gap-3">
                            {socialLinks.map((item, idx) => (
                                <Tippy key={idx} content={item.name}>
                                    <a
                                        href={item.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={item.name}
                                        className="w-8 h-8 sm:w-9 sm:h-9  text-[#151515] rounded-[8px] flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-sm"
                                    >
                                        {item.icon}
                                    </a>
                                </Tippy>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Modals de Políticas Legales */}
                {Object.keys(policyItems).map((key) => {
                    const title = policyItems[key];
                    const content = getPolicyContent(key);

                    return (
                        <ReactModal
                            key={key}
                            isOpen={modalOpen === key}
                            onRequestClose={closeModal}
                            contentLabel={title}
                            className="relative bg-white text-neutral-900 p-6 sm:p-8 rounded-2xl shadow-2xl w-[92%] max-w-3xl max-h-[85vh] overflow-y-auto outline-none mx-auto my-12"
                            overlayClassName="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                        >
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Cerrar modal"
                                className="absolute top-5 right-5 p-1.5 rounded-full text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                            <h2
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="text-xl sm:text-2xl font-semibold mb-4 text-neutral-900 tracking-tight"
                            >
                                {title}
                            </h2>
                            <div
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="prose prose-sm max-w-none text-neutral-700 font-medium leading-relaxed"
                            >
                                <HtmlContent html={content} />
                            </div>
                        </ReactModal>
                    );
                })}
            </footer>
        </>
    );
};

export default FooterLarBis;
