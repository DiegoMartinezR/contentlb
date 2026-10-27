import React from "react";
import { resolveSystemAsset } from "./bannerUtils";

const BannerJustImageMicjc = ({ data }) => {
    const {
        background,
        button_link,
        class: customClass = "",
    } = data;

    const backgroundUrl = resolveSystemAsset(background);

    const content = (
        <div className="relative w-full aspect-[4/3] sm:aspect-[6/3] lg:aspect-[7/3] xl:aspect-[8/3] rounded-[1rem] md:rounded-[2rem] overflow-hidden shadow-xl">
            <img
                src={backgroundUrl || "/api/cover/thumbnail/null"}
                alt="Banner"
                className="w-full h-full object-cover object-center block"
                onError={(e) =>
                    (e.target.src = "/api/cover/thumbnail/null")
                }
            />
        </div>
    );

    return (
        <section className={`pt-28 sm:pt-36 md:pt-40 lg:pt-44 pb-12 md:pb-16 bg-white ${customClass}`}>
            <div className=" mx-auto px-primary 2xl:px-[5%] 2xl:max-w-[1600px]">
                {button_link ? (
                    <a href={button_link} className="block hover:scale-[1.01] transition-transform duration-300">
                        {content}
                    </a>
                ) : (
                    content
                )}
            </div>
        </section>
    );
};

export default BannerJustImageMicjc;
