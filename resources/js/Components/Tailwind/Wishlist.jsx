import React from "react";

const WishlistLarBis = React.lazy(() => import("./Wishlists/WishlistLarBis"));

const Wishlist = ({ which, ...props }) => {
    const getWishlist = () => {
        switch (which) {
            case "WishlistLarBis":
                return <WishlistLarBis {...props} />;
            default:
                return <WishlistLarBis {...props} />;
        }
    };
    return getWishlist();
};

export default Wishlist;
