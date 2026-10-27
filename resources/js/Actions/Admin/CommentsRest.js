import BasicRest from "../BasicRest";
import { Fetch } from "sode-extend-react";

class CommentsRest extends BasicRest {
    path = "admin/comments";
    extraParams = {};

    constructor() {
        super();
        const basePaginate = this.paginate;
        this.paginate = (params = {}) => {
            return basePaginate.call(this, {
                ...this.extraParams,
                ...params,
            });
        };
    }

    setExtraParams = (params) => {
        this.extraParams = params || {};
    };

    toggleStatus = async (id, status) => {
        try {
            const { status: resStatus, result } = await Fetch(`/api/${this.path}/status`, {
                method: "POST",
                body: JSON.stringify({ id, status }),
            });
            if (!resStatus) throw new Error(result?.message || "Error al actualizar estado");
            return result;
        } catch (error) {
            console.error("Error en toggleStatus:", error);
            throw error;
        }
    };

    archive = async (id) => {
        try {
            const { status: resStatus, result } = await Fetch(`/api/${this.path}/archive`, {
                method: "POST",
                body: JSON.stringify({ id }),
            });
            if (!resStatus) throw new Error(result?.message || "Error al archivar comentario");
            return result;
        } catch (error) {
            console.error("Error en archive:", error);
            throw error;
        }
    };

    restoreComment = async (id) => {
        try {
            const { status: resStatus, result } = await Fetch(`/api/${this.path}/restore`, {
                method: "POST",
                body: JSON.stringify({ id }),
            });
            if (!resStatus) throw new Error(result?.message || "Error al restaurar comentario");
            return result;
        } catch (error) {
            console.error("Error en restoreComment:", error);
            throw error;
        }
    };
}

export default CommentsRest;
