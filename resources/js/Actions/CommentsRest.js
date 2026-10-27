import { Fetch } from "sode-extend-react";

class CommentsRest {
    path = "comments";

    byItem = async (itemId) => {
        try {
            const { status, result } = await Fetch(`/api/${this.path}/item/${itemId}`, {
                method: "GET",
            });
            if (!status) throw new Error(result?.message || "Error al obtener comentarios");
            return result.data ?? null;
        } catch (error) {
            console.error("Error en CommentsRest.byItem:", error);
            return null;
        }
    };

    save = async (request) => {
        try {
            const { status, result } = await Fetch(`/api/${this.path}`, {
                method: "POST",
                body: JSON.stringify(request),
            });
            if (!status) throw new Error(result?.message || "Error al enviar comentario");
            return result;
        } catch (error) {
            console.error("Error en CommentsRest.save:", error);
            throw error;
        }
    };

    helpful = async (id) => {
        try {
            const { status, result } = await Fetch(`/api/${this.path}/${id}/helpful`, {
                method: "POST",
            });
            if (!status) throw new Error(result?.message || "Error al votar");
            return result.data ?? null;
        } catch (error) {
            console.error("Error en CommentsRest.helpful:", error);
            return null;
        }
    };
}

export default CommentsRest;
