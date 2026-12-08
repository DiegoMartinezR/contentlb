import React from "react";

const SliderSimple = React.lazy(() => import("./Sliders/SliderSimple"));
const SliderBoxed = React.lazy(() => import("./Sliders/SliderBoxed"));
const SliderSearch = React.lazy(() => import("./Sliders/SliderSearch"));
const SliderInteractive = React.lazy(
    () => import("./Sliders/SliderInteractive"),
);
const SliderBananaLab = React.lazy(() => import("./Sliders/SliderBananaLab"));
const SliderBrandsPaani = React.lazy(
    () => import("./Sliders/SliderBrandsPaani"),
);
const SliderJustImage = React.lazy(() => import("./Sliders/SliderJustImage"));
const SliderFeaturedMakita = React.lazy(
    () => import("./Sliders/SliderFeaturedMakita"),
);
const SliderTwoColumnSwiper = React.lazy(
    () => import("./Sliders/SliderTwoColumnSwiper"),
);
const SliderPideloPe = React.lazy(() => import("./Sliders/SliderPideloPe"));
const SliderMultivet = React.lazy(() => import("./Sliders/SliderMultivet"));
const SliderIbergruas = React.lazy(() => import("./Sliders/SliderIbergruas"));
const SliderProductBannerKatya = React.lazy(
    () => import("./Sliders/SliderProductBannerKatya"),
);
const SliderFirstClass = React.lazy(() => import("./Sliders/SliderFirstClass"));
import SliderLaPetaca from "./Sliders/SliderLaPetaca";
const SliderHostinfinity = React.lazy(
    () => import("./Sliders/SliderHostinfinity"),
);
const SliderHostinfinityV2 = React.lazy(
    () => import("./Sliders/SliderHostinfinityV2"),
);
const SliderPremium = React.lazy(() => import("./Sliders/SliderPremium"));
const SliderLaPetacaContact = React.lazy(() => import("./Sliders/SliderLaPetacaContact"));
const SliderFimesac = React.lazy(() => import("./Sliders/SliderFimesac"));
const SliderNgs = React.lazy(() => import("./Sliders/SliderNgs"));
const HeroRhino = React.lazy(() => import("./Sliders/HeroRhino"));
const SliderLarBis = React.lazy(() => import("./Sliders/SliderLarBis"));


const Slider = ({ which, data, sliders, generals = [] }) => {
    // Si un slider está vinculado a una campaña (Tag) con productos asociados,
    // su botón redirige a la tienda filtrada por esa etiqueta (/tienda?tag={tag_id}).
    const resolvedSliders = React.useMemo(() => {
        if (!Array.isArray(sliders)) return sliders;
        return sliders.map((slide) => {
            if (!slide) return slide;
            const hasCampaignWithItems =
                Boolean(slide.tag_id) &&
                (Boolean(slide.campaign_tag_url) || Number(slide.tag?.items_count ?? 0) > 0);
            if (hasCampaignWithItems) {
                return {
                    ...slide,
                    button_link: slide.campaign_tag_url || `/tienda?tag=${slide.tag_id}`,
                };
            }
            return slide;
        });
    }, [sliders]);

    const seoSlider = resolvedSliders?.find((slide) => (slide.is_seo === true || slide.is_seo === 1) && slide.seo_h1);

    const getSlider = () => {
        switch (which) {
            case "SliderPremium":
                return (
                    <SliderPremium
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );
            case "SliderSimple":
                return <SliderSimple data={data} items={resolvedSliders} />;
            case "SliderSearch":
                return <SliderSearch data={data} items={resolvedSliders} />;
            case "SliderBoxed":
                return <SliderBoxed data={data} sliders={resolvedSliders} />;
            case "SliderInteractive":
                return (
                    <SliderInteractive
                        data={data}
                        items={resolvedSliders}
                        generals={generals}
                    />
                );
            case "SliderBananaLab":
                return <SliderBananaLab data={data} items={resolvedSliders} />;
            case "SliderJustImage":
                return <SliderJustImage data={data} items={resolvedSliders} />;
            case "SliderBrandsPaani":
                return <SliderBrandsPaani data={data} items={resolvedSliders} />;
            case "SliderFeaturedMakita":
                return <SliderFeaturedMakita data={data} items={resolvedSliders} />;
            case "SliderTwoColumnSwiper":
                return <SliderTwoColumnSwiper data={data} items={resolvedSliders} />;
            case "SliderPideloPe":
                return <SliderPideloPe data={data} items={resolvedSliders} />;
            case "SliderMultivet":
                return (
                    <SliderMultivet
                        data={data}
                        items={resolvedSliders}
                        generals={generals}
                    />
                );
            case "SliderIbergruas":
                return (
                    <SliderIbergruas
                        data={data}
                        items={resolvedSliders}
                        generals={generals}
                    />
                );
            case "SliderProductBannerKatya":
                return (
                    <SliderProductBannerKatya
                        data={data}
                        items={resolvedSliders}
                        generals={generals}
                    />
                );
            case "SliderFirstClass":
                return <SliderFirstClass data={data} sliders={resolvedSliders} />;
            case "SliderLaPetaca":
                return (
                    <SliderLaPetaca
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );
            case "SliderLaPetacaContact":
                return (
                    <SliderLaPetacaContact
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );
            case "SliderHostinfinity":
                return (
                    <SliderHostinfinity
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );
            case "SliderHostinfinityV2":
                return (
                    <SliderHostinfinityV2
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );
            case "SliderFimesac":
                return (
                    <SliderFimesac
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );
            case "SliderNgs":
                return (
                    <SliderNgs
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );

            case "HeroRhino":
                return (
                    <HeroRhino
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );
            case "SliderLarBis":
                return (
                    <SliderLarBis
                        items={resolvedSliders}
                        data={data}
                        generals={generals}
                    />
                );
            default:
                return (
                    <div className="w-full px-[5%] replace-max-w-here p-4 mx-auto">
                        - No Hay componente <b>{which}</b> -
                    </div>
                );
        }
    };
    return (
        <>
            {seoSlider && <h1 className="sr-only">{seoSlider.seo_h1}</h1>}
            {getSlider()}
        </>
    );
};

export default Slider;
