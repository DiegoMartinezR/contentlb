import React from "react";

const ProductB2BLarbis = React.lazy(() => import("./B2bProducts/ProductB2BLarbis"));
const B2bBannerProductLarbis = React.lazy(() => import("./B2bProducts/B2bBannerProductLarbis"));

const B2bProduct = ({
    data,
    items,
    which,
    generals,
}) => {
    const getComponent = () => {
        switch (which) {
            case "B2bBannerProductLarbis":
                return <B2bBannerProductLarbis data={data} items={items} generals={generals} />;
            case "ProductB2BLarbis":
            default:
                return <ProductB2BLarbis data={data} items={items} generals={generals} />;
        }
    };

    return getComponent();
};

export default B2bProduct;
