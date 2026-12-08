import { Local } from "sode-extend-react";
import Global from "./Global";

/**
 * RecentlyViewedHelper
 * 
 * Gestiona el historial de productos recientemente vistos en el cliente (localStorage).
 * Funciona tanto para usuarios autenticados como para invitados ("no necesariamente logueado").
 * Notifica cambios a través del evento de ventana "recently-viewed-updated".
 */
class RecentlyViewedHelper {
    /**
     * Clave única de almacenamiento en localStorage
     */
    static getStorageKey() {
        const appPrefix =
            typeof Global !== "undefined" && Global?.APP_CORRELATIVE
                ? Global.APP_CORRELATIVE
                : "app";
        return `${appPrefix}_recently_viewed`;
    }

    /**
     * Obtiene la lista de productos recientemente vistos.
     * Permite excluir opcionalmente el producto actual (por id o slug).
     *
     * @param {string|number|null} excludeId - ID del producto a omitir (ej: producto actualmente visualizado)
     * @param {string|null} excludeSlug - Slug del producto a omitir
     * @returns {Array} Lista de productos recientemente vistos
     */
    static getRecentlyViewed(excludeId = null, excludeSlug = null) {
        try {
            const key = this.getStorageKey();
            const data = Local.get(key);
            if (!Array.isArray(data)) return [];

            return data.filter((item) => {
                if (!item) return false;
                if (excludeId && item.id !== undefined && String(item.id) === String(excludeId)) {
                    return false;
                }
                if (excludeSlug && item.slug && String(item.slug).trim() === String(excludeSlug).trim()) {
                    return false;
                }
                return true;
            });
        } catch (error) {
            console.error("Error al obtener productos recientemente vistos:", error);
            return [];
        }
    }

    /**
     * Agrega un producto al historial de vistos recientemente.
     * Coloca el producto al inicio del array y remueve duplicados.
     * Limita el historial a 20 productos para optimizar almacenamiento.
     *
     * @param {Object} product - Objeto producto a registrar
     * @returns {Array} Historial actualizado
     */
    static addProduct(product) {
        if (!product || (!product.id && !product.slug)) return [];

        try {
            const key = this.getStorageKey();
            let currentList = Local.get(key);
            if (!Array.isArray(currentList)) {
                currentList = [];
            }

            // Filtrar duplicados del mismo producto
            const filtered = currentList.filter((item) => {
                if (!item) return false;
                if (product.id && item.id !== undefined) {
                    return String(item.id) !== String(product.id);
                }
                if (product.slug && item.slug) {
                    return String(item.slug).trim() !== String(product.slug).trim();
                }
                return true;
            });

            // Estructura limpia y completa con todas las propiedades que requiere CardProductLarBis
            const cleanProduct = {
                id: product.id,
                name: product.name,
                slug: product.slug,
                sku: product.sku,
                image: product.image,
                images: product.images,
                price: product.price,
                discount: product.discount,
                final_price: product.final_price,
                category: product.category,
                category_id: product.category_id,
                subcategory: product.subcategory,
                brand: product.brand,
                badge: product.badge,
                badges: product.badges,
                tags: product.tags,
                comments: product.comments,
                agrupador: product.agrupador,
                color: product.color,
                colors: product.colors,
                colors_group: product.colors_group,
                summary: product.summary,
                most_view: product.most_view,
                views: product.views,
            };

            // Insertar al inicio (el más reciente primero) y limitar a 20 elementos
            const updated = [cleanProduct, ...filtered].slice(0, 20);

            Local.set(key, updated);

            // Disparar evento en el window para actualización en tiempo real
            if (typeof window !== "undefined") {
                window.dispatchEvent(
                    new CustomEvent("recently-viewed-updated", {
                        detail: { product: cleanProduct, items: updated },
                    })
                );
            }

            return updated;
        } catch (error) {
            console.error("Error al registrar producto recientemente visto:", error);
            return [];
        }
    }

    /**
     * Limpia completamente el historial de productos recientemente vistos
     */
    static clear() {
        try {
            const key = this.getStorageKey();
            Local.delete(key);
            if (typeof window !== "undefined") {
                window.dispatchEvent(
                    new CustomEvent("recently-viewed-updated", {
                        detail: { items: [] },
                    })
                );
            }
        } catch (error) {
            console.error("Error al limpiar historial de recientemente vistos:", error);
        }
    }
}

export default RecentlyViewedHelper;
