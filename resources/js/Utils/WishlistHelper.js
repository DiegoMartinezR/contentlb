import LaravelSession from "./LaravelSession";
import Swal from "sweetalert2";

class WishlistHelper {
    static _items = [];
    static _ids = new Set();
    static _initialized = false;
    static _loadedUserId = null;
    static _loadingPromise = null;

    /**
     * Obtiene el ID del usuario autenticado actual (o null si es invitado)
     */
    static getUserId(user = null) {
        if (user === false) return null;
        if (user && typeof user === "object") {
            return user.id ?? null;
        }
        if (typeof LaravelSession !== "undefined" && LaravelSession?.id) {
            return LaravelSession.id;
        }
        return null;
    }

    /**
     * Indica si hay un usuario autenticado
     */
    static isAuthenticated(user = null) {
        return Boolean(this.getUserId(user));
    }

    /**
     * Muestra una alerta indicando que debe iniciar sesión para usar la lista de deseos
     */
    static promptLogin(
        message = "Debes iniciar sesión para guardar y ver productos en tu lista de deseos."
    ) {
        return Swal.fire({
            icon: "info",
            title: "Inicia sesión",
            text: message,
            showCancelButton: true,
            confirmButtonColor: "#171717",
            cancelButtonColor: "#737373",
            confirmButtonText: "Iniciar sesión",
            cancelButtonText: "Cancelar",
            reverseButtons: true,
        }).then((result) => {
            if (result.isConfirmed && typeof window !== "undefined") {
                window.location.href = "/iniciar-sesion";
            }
            return result.isConfirmed;
        });
    }

    /**
     * Reinicia el estado en memoria (ej. al cerrar sesión o no estar autenticado)
     */
    static reset(dispatch = true) {
        this._items = [];
        this._ids = new Set();
        this._initialized = false;
        this._loadedUserId = null;
        this._loadingPromise = null;
        if (dispatch) {
            this.dispatchUpdate([], null, null);
        }
    }

    /**
     * Carga la lista de deseos desde la base de datos para el usuario autenticado
     */
    static async loadWishlist(user = null, force = false) {
        const userId = this.getUserId(user);

        if (!userId) {
            this._items = [];
            this._ids = new Set();
            this._initialized = true;
            this._loadedUserId = null;
            this._loadingPromise = null;
            this.dispatchUpdate([], null, null);
            return [];
        }

        if (!force && this._initialized && String(this._loadedUserId) === String(userId)) {
            return this._items;
        }

        if (!force && this._loadingPromise && String(this._loadedUserId) === String(userId)) {
            return this._loadingPromise;
        }

        this._loadedUserId = userId;
        this._loadingPromise = (async () => {
            try {
                const response = await fetch("/api/wishlist", {
                    method: "GET",
                    credentials: "same-origin",
                    headers: {
                        Accept: "application/json",
                        "X-Requested-With": "XMLHttpRequest",
                    },
                });

                if (!response.ok) {
                    this._items = [];
                    this._ids = new Set();
                    this._initialized = true;
                    this.dispatchUpdate([], null, null);
                    return [];
                }

                const resData = await response.json();
                const items = Array.isArray(resData?.data) ? resData.data : [];
                const ids = Array.isArray(resData?.ids)
                    ? resData.ids.map(String)
                    : items.map((item) => String(item.id));

                this._items = items;
                this._ids = new Set(ids);
                this._initialized = true;

                this.dispatchUpdate(items, null, null);
                return items;
            } catch (error) {
                console.error("Error al cargar la lista de deseos:", error);
                return this._items;
            } finally {
                this._loadingPromise = null;
            }
        })();

        return this._loadingPromise;
    }

    /**
     * Obtiene la lista de deseos en memoria para el usuario autenticado
     */
    static getWishlist(user = null) {
        if (!this.isAuthenticated(user)) return [];
        return this._items;
    }

    /**
     * Retorna el número total de productos en la lista de deseos
     */
    static getWishlistCount(user = null) {
        if (!this.isAuthenticated(user)) return 0;
        return this._items.length;
    }

    /**
     * Verifica si un producto específico se encuentra en la lista de deseos
     */
    static isInWishlist(productId, user = null) {
        if (!productId || !this.isAuthenticated(user)) return false;
        const target = String(productId);
        if (this._ids.has(target)) return true;
        return this._items.some(
            (item) => String(item?.id ?? "") === target || String(item?.slug ?? "") === target
        );
    }

    /**
     * Agrega o elimina un producto de la lista de deseos en la base de datos
     */
    static async toggleWishlist(product, user = null, showAlert = true) {
        if (!this.isAuthenticated(user)) {
            this.promptLogin("Debes iniciar sesión para guardar productos en tu lista de deseos.");
            return false;
        }

        const itemId = product?.id;
        if (!itemId) return false;

        try {
            const response = await fetch("/api/wishlist/toggle", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-Requested-With": "XMLHttpRequest",
                },
                body: JSON.stringify({ item_id: itemId }),
            });

            if (response.status === 401) {
                this.reset(true);
                this.promptLogin("Debes iniciar sesión para guardar productos en tu lista de deseos.");
                return false;
            }

            if (!response.ok) {
                throw new Error("No se pudo actualizar la lista de deseos");
            }

            const resData = await response.json();
            const items = Array.isArray(resData?.data) ? resData.data : [];
            const ids = Array.isArray(resData?.ids)
                ? resData.ids.map(String)
                : items.map((item) => String(item.id));
            const added = Boolean(resData?.added);

            this._items = items;
            this._ids = new Set(ids);
            this._initialized = true;

            this.dispatchUpdate(items, itemId, added);

            if (showAlert) {
                const productName = product.name || "Producto";
                Swal.fire({
                    toast: true,
                    position: "bottom-end",
                    icon: added ? "success" : "info",
                    title: added
                        ? `"${productName}" añadido a tu lista de deseos`
                        : `"${productName}" eliminado de tu lista de deseos`,
                    showConfirmButton: false,
                    timer: 2000,
                    timerProgressBar: true,
                });
            }

            return added;
        } catch (error) {
            console.error("Error al actualizar la lista de deseos:", error);
            if (showAlert) {
                Swal.fire({
                    toast: true,
                    position: "bottom-end",
                    icon: "error",
                    title: "No se pudo actualizar tu lista de deseos",
                    showConfirmButton: false,
                    timer: 2500,
                    timerProgressBar: true,
                });
            }
            return this.isInWishlist(itemId, user);
        }
    }

    /**
     * Remueve un producto específico de la lista de deseos en la base de datos
     */
    static async removeFromWishlist(productId, user = null, showAlert = true) {
        if (!this.isAuthenticated(user)) {
            this.promptLogin("Debes iniciar sesión para gestionar tu lista de deseos.");
            return [];
        }

        if (!productId) return this._items;
        const target = this._items.find((item) => String(item?.id) === String(productId));

        try {
            const response = await fetch(`/api/wishlist/${encodeURIComponent(productId)}`, {
                method: "DELETE",
                credentials: "same-origin",
                headers: {
                    Accept: "application/json",
                    "X-Requested-With": "XMLHttpRequest",
                },
            });

            if (response.status === 401) {
                this.reset(true);
                this.promptLogin("Debes iniciar sesión para gestionar tu lista de deseos.");
                return [];
            }

            if (!response.ok) {
                throw new Error("No se pudo eliminar el producto de la lista de deseos");
            }

            const resData = await response.json();
            const items = Array.isArray(resData?.data) ? resData.data : [];
            const ids = Array.isArray(resData?.ids)
                ? resData.ids.map(String)
                : items.map((item) => String(item.id));

            this._items = items;
            this._ids = new Set(ids);
            this._initialized = true;

            this.dispatchUpdate(items, productId, false);

            if (showAlert && target) {
                Swal.fire({
                    toast: true,
                    position: "bottom-end",
                    icon: "info",
                    title: `"${target.name || "Producto"}" eliminado de tu lista de deseos`,
                    showConfirmButton: false,
                    timer: 2000,
                    timerProgressBar: true,
                });
            }

            return items;
        } catch (error) {
            console.error("Error al eliminar de la lista de deseos:", error);
            return this._items;
        }
    }

    /**
     * Vacía toda la lista de deseos del usuario autenticado en la base de datos
     */
    static async clearWishlist(user = null, showAlert = true) {
        if (!this.isAuthenticated(user)) {
            this.promptLogin("Debes iniciar sesión para gestionar tu lista de deseos.");
            return [];
        }

        try {
            const response = await fetch("/api/wishlist", {
                method: "DELETE",
                credentials: "same-origin",
                headers: {
                    Accept: "application/json",
                    "X-Requested-With": "XMLHttpRequest",
                },
            });

            if (response.status === 401) {
                this.reset(true);
                this.promptLogin("Debes iniciar sesión para gestionar tu lista de deseos.");
                return [];
            }

            if (!response.ok) {
                throw new Error("No se pudo vaciar la lista de deseos");
            }

            this._items = [];
            this._ids = new Set();
            this._initialized = true;

            this.dispatchUpdate([], null, false);

            if (showAlert) {
                Swal.fire({
                    toast: true,
                    position: "bottom-end",
                    icon: "info",
                    title: "Lista de deseos vaciada",
                    showConfirmButton: false,
                    timer: 2000,
                    timerProgressBar: true,
                });
            }

            return [];
        } catch (error) {
            console.error("Error al vaciar la lista de deseos:", error);
            return this._items;
        }
    }

    /**
     * Emite un evento en la ventana para sincronizar en tiempo real todos los componentes
     */
    static dispatchUpdate(wishlist, productId = null, added = null) {
        if (typeof window !== "undefined") {
            window.dispatchEvent(
                new CustomEvent("wishlist-updated", {
                    detail: {
                        wishlist,
                        count: Array.isArray(wishlist) ? wishlist.length : 0,
                        productId: productId ? String(productId) : null,
                        added,
                    },
                })
            );
        }
    }
}

export default WishlistHelper;
