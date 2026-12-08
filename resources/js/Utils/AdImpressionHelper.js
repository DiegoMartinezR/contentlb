import Global from "./Global";

class AdImpressionHelper {
    static getStorageKey() {
        const appPrefix =
            typeof Global !== "undefined" && Global.APP_CORRELATIVE
                ? Global.APP_CORRELATIVE
                : "app";
        return `${appPrefix}_ad_impressions`;
    }

    static getMap() {
        try {
            if (typeof window === "undefined" || !window.localStorage) {
                return {};
            }
            const raw = window.localStorage.getItem(this.getStorageKey());
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === "object" && !Array.isArray(parsed)
                ? parsed
                : {};
        } catch (error) {
            console.error("AdImpressionHelper.getMap error:", error);
            return {};
        }
    }

    static getCount(adId) {
        if (!adId) return 0;
        const map = this.getMap();
        const val = Number(map[String(adId)] || 0);
        return Number.isFinite(val) && val > 0 ? val : 0;
    }

    /**
     * Determina si un anuncio aún puede mostrarse según su max_impressions global
     * (cuenta por igual en cualquier página del sitio).
     */
    static canShow(ad) {
        if (!ad) return false;
        const limit = Number(ad.max_impressions);
        if (!Number.isFinite(limit) || limit <= 0) {
            return true;
        }
        const adKey = ad.id || ad.image;
        if (!adKey) return true;
        return this.getCount(adKey) < limit;
    }

    /**
     * Incrementa el contador global de apariciones para un anuncio específico.
     */
    static recordImpression(ad) {
        if (!ad) return 0;
        const adKey = ad.id || ad.image;
        if (!adKey) return 0;

        try {
            if (typeof window === "undefined" || !window.localStorage) {
                return 0;
            }
            const map = this.getMap();
            const key = String(adKey);
            const nextCount = this.getCount(key) + 1;
            map[key] = nextCount;
            window.localStorage.setItem(this.getStorageKey(), JSON.stringify(map));
            return nextCount;
        } catch (error) {
            console.error("AdImpressionHelper.recordImpression error:", error);
            return 0;
        }
    }
}

export default AdImpressionHelper;
