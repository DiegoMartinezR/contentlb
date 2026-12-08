import React, { useEffect, useRef, useState } from "react";
import { Heart, ShoppingBag, Trash2, ArrowRight, Home, ChevronRight, Lock, Loader2 } from "lucide-react";
import WishlistHelper from "../../../Utils/WishlistHelper";
import CardProductLarBis from "../Products/Components/CardProductLarBis";
import Swal from "sweetalert2";

/**
 * WishlistLarBis — Componente de Lista de Deseos con la identidad visual de LarBis
 * 
 * - Lista de deseos persistente en base de datos exclusivamente para usuarios autenticados
 * - Cuadrícula responsiva con tarjetas CardProductLarBis
 * - Sincronización en tiempo real vía eventos custom 'wishlist-updated'
 * - Acciones masivas: "Añadir todo al carrito" y "Vaciar lista"
 * - Estado de inicio de sesión para usuarios invitados y estado vacío elegante
 */
const WishlistLarBis = ({
    data = {},
    cart = [],
    setCart,
    isUser = null,
}) => {
    const isLoggedIn = WishlistHelper.isAuthenticated(isUser);
    const [wishlist, setWishlist] = useState(() => WishlistHelper.getWishlist(isUser));
    const [isLoading, setIsLoading] = useState(() => isLoggedIn && !WishlistHelper._initialized);
    const promptedLoginRef = useRef(false);

    // Cargar desde BD si está autenticado o mostrar alerta de inicio de sesión si es invitado
    useEffect(() => {
        let isMounted = true;

        if (!isLoggedIn) {
            setWishlist([]);
            setIsLoading(false);
            if (!promptedLoginRef.current) {
                promptedLoginRef.current = true;
                WishlistHelper.promptLogin(
                    "Debes iniciar sesión para ver y gestionar tu lista de deseos."
                );
            }
        } else {
            promptedLoginRef.current = false;
            setIsLoading(true);
            WishlistHelper.loadWishlist(isUser, true).then((items) => {
                if (isMounted) {
                    setWishlist(Array.isArray(items) ? items : []);
                    setIsLoading(false);
                }
            });
        }

        const handleWishlistUpdated = (e) => {
            if (!isMounted) return;
            if (!WishlistHelper.isAuthenticated(isUser)) {
                setWishlist([]);
                return;
            }
            if (e?.detail?.wishlist) {
                setWishlist(e.detail.wishlist);
            } else {
                setWishlist(WishlistHelper.getWishlist(isUser));
            }
        };

        window.addEventListener("wishlist-updated", handleWishlistUpdated);
        return () => {
            isMounted = false;
            window.removeEventListener("wishlist-updated", handleWishlistUpdated);
        };
    }, [isLoggedIn, isUser?.id]);

    // Vaciar lista de deseos con confirmación
    const handleClearWishlist = () => {
        if (!isLoggedIn || !wishlist || wishlist.length === 0) return;

        Swal.fire({
            title: "¿Vaciar tu lista de deseos?",
            text: "Se eliminarán todos los productos que has guardado.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#171717",
            cancelButtonColor: "#d33",
            confirmButtonText: "Sí, vaciar",
            cancelButtonText: "Cancelar",
            reverseButtons: true,
        }).then(async (result) => {
            if (result.isConfirmed) {
                await WishlistHelper.clearWishlist(isUser, true);
            }
        });
    };

    // Añadir todos los productos disponibles de la lista al carrito
    const handleAddAllToCart = () => {
        if (!wishlist || wishlist.length === 0 || typeof setCart !== "function") return;

        const currentCart = Array.isArray(cart) ? structuredClone(cart) : [];
        let addedCount = 0;

        wishlist.forEach((item) => {
            // Verificar stock si no es ilimitado
            if (!item.stock_unlimited && item.stock !== undefined && item.stock <= 0) {
                return;
            }

            const itemPrice = Number(item.price) || 0;
            const itemDiscount = Number(item.discount) || 0;
            const itemFinalPrice =
                Number(item.final_price) ||
                (itemDiscount > 0 && itemDiscount < itemPrice ? itemDiscount : itemPrice);

            const payload = {
                ...item,
                price: itemPrice,
                discount: itemDiscount,
                final_price: itemFinalPrice,
                image: item.image || item.images?.[0]?.url || "",
            };

            const index = currentCart.findIndex((x) => x.id === item.id);
            if (index === -1) {
                currentCart.push({ ...payload, quantity: 1 });
            } else {
                currentCart[index].quantity = (currentCart[index].quantity || 1) + 1;
            }
            addedCount++;
        });

        setCart(currentCart);

        Swal.fire({
            toast: true,
            position: "bottom-end",
            icon: "success",
            title: `Se añadieron ${addedCount} productos al carrito`,
            showConfirmButton: false,
            timer: 2500,
            timerProgressBar: true,
        });
    };

    const title = data?.title || "Mi Lista de Deseos";
    const subtitle = data?.subtitle || "Tus artículos guardados para consultar o comprar cuando quieras";
    const emptyTitle = data?.empty_title || "Tu lista de deseos está vacía";
    const emptyText =
        data?.empty_text ||
        "Guarda los productos que más te gustan haciendo clic en el corazón mientras exploras nuestra tienda.";
    const emptyBtnText = data?.empty_button_text || "Explorar la tienda";
    const emptyBtnUrl = data?.empty_button_url || "/tienda";

    return (
        <section className="w-full min-h-[70vh] pt-28 sm:pt-36 md:pt-40 3xl:pt-44 pb-8 sm:pb-12 lg:pb-16">
            <div className="w-full max-w-[2000px] mx-auto px-[3%] min-[1600px]:px-[5%]">
                {/* Migas de pan (Breadcrumb) */}
                <nav className="flex items-center gap-2 text-xs sm:text-sm text-neutral-500 mb-6 sm:mb-8 font-['Epilogue',sans-serif]">
                    <a href="/" className="hover:text-black flex items-center gap-1 transition-colors">
                        <Home className="w-3.5 h-3.5" />
                        <span>Inicio</span>
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="text-black font-medium">Lista de Deseos</span>
                </nav>

                {/* Encabezado Principal */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 sm:pb-8 border-b border-neutral-200/80 mb-8 sm:mb-12">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1
                                style={{ fontFamily: "'Epilogue', sans-serif" }}
                                className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-black tracking-tight"
                            >
                                {title}
                            </h1>
                            {wishlist.length > 0 && (
                                <span className="px-3 py-1 bg-black text-white text-xs font-semibold rounded-full font-['Epilogue',sans-serif]">
                                    {wishlist.length}
                                </span>
                            )}
                        </div>
                        <p className="text-sm sm:text-[15px] text-neutral-600 mt-2 font-normal">
                            {subtitle}
                        </p>
                    </div>

                    {/* Botones de acción masiva */}
                    {wishlist.length > 0 && (
                        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
                            <button
                                type="button"
                                onClick={handleClearWishlist}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-neutral-300 text-xs sm:text-sm font-medium text-neutral-700 bg-white hover:bg-neutral-50 hover:text-red-600 transition-colors shadow-sm cursor-pointer"
                            >
                                <Trash2 className="w-4 h-4" />
                                <span>Vaciar lista</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleAddAllToCart}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-black text-white text-xs sm:text-sm font-medium hover:bg-neutral-800 transition-colors shadow-sm cursor-pointer"
                            >
                                <ShoppingBag className="w-4 h-4" />
                                <span>Añadir todo al carrito</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Estado según autenticación / carga / productos */}
                {!isLoggedIn ? (
                    /* Estado para Usuario Invitado (No Logueado) */
                    <div className="max-w-xl mx-auto py-16 sm:py-24 text-center">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 border border-neutral-200/60 shadow-inner">
                            <Lock className="w-9 h-9 sm:w-11 sm:h-11 stroke-[1.35] text-neutral-500" />
                        </div>
                        <h2
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="text-xl sm:text-2xl font-semibold text-black tracking-tight mb-3"
                        >
                            Inicia sesión para ver tu lista de deseos
                        </h2>
                        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed mb-8 max-w-md mx-auto">
                            Tu lista de deseos se guarda únicamente en tu cuenta para que puedas consultarla desde cualquier dispositivo.
                        </p>
                        <a
                            href="/iniciar-sesion"
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-black text-white rounded-lg text-sm font-semibold tracking-wide hover:bg-neutral-800 transition-all shadow-md hover:shadow-lg group"
                        >
                            <span>Iniciar sesión</span>
                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </a>
                    </div>
                ) : isLoading ? (
                    /* Estado de Carga */
                    <div className="py-20 flex flex-col items-center justify-center text-neutral-500">
                        <Loader2 className="w-8 h-8 animate-spin text-black mb-3" />
                        <p className="text-sm">Cargando tu lista de deseos...</p>
                    </div>
                ) : wishlist.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
                        {wishlist.map((product, idx) => (
                            <div key={product.id || idx} className="h-full flex flex-col">
                                <CardProductLarBis
                                    product={product}
                                    cart={cart}
                                    setCart={setCart}
                                />
                            </div>
                        ))}
                    </div>
                ) : (
                    /* Estado Vacío Elegante */
                    <div className="max-w-xl mx-auto py-16 sm:py-24 text-center">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 border border-neutral-200/60 shadow-inner">
                            <Heart className="w-10 h-10 sm:w-12 sm:h-12 stroke-[1.25] text-neutral-400" />
                        </div>
                        <h2
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="text-xl sm:text-2xl font-semibold text-black tracking-tight mb-3"
                        >
                            {emptyTitle}
                        </h2>
                        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed mb-8 max-w-md mx-auto">
                            {emptyText}
                        </p>
                        <a
                            href={emptyBtnUrl}
                            style={{ fontFamily: "'Epilogue', sans-serif" }}
                            className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-black text-white rounded-lg text-sm font-semibold tracking-wide hover:bg-neutral-800 transition-all shadow-md hover:shadow-lg group"
                        >
                            <span>{emptyBtnText}</span>
                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </a>
                    </div>
                )}
            </div>
        </section>
    );
};

export default WishlistLarBis;
