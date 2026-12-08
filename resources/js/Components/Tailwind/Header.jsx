import React from "react";

const HeaderContact = React.lazy(() => import("./Headers/HeaderContact"));
const HeaderSearchContact = React.lazy(
    () => import("./Headers/HeaderSearchContact"),
);
const HeaderSearch = React.lazy(() => import("./Headers/HeaderSearch"));
const HeaderSimple = React.lazy(() => import("./Headers/HeaderSimple"));
const HeaderSearchB = React.lazy(() => import("./Headers/HeaderSearchB"));
const HeaderIbergruas = React.lazy(() => import("./Headers/HeaderIbergruas"));
const HeaderSearchDental = React.lazy(
    () => import("./Headers/HeaderSearchDental"),
);
const HeaderSticky = React.lazy(() => import("./Headers/HeaderSticky"));
const HeaderMiBalon = React.lazy(() => import("./Headers/HeaderMiBalon"));
const HeaderTwenty = React.lazy(() => import("./Headers/HeaderTwenty"));

const HeaderSearchPaani = React.lazy(
    () => import("./Headers/HeaderSearchPaani"),
);
const HeaderBananaLab = React.lazy(() => import("./Headers/HeaderBananaLab"));
const HeaderSearchMenu = React.lazy(() => import("./Headers/HeaderSearchMenu"));
const HeaderSearchMenuSF = React.lazy(
    () => import("./Headers/HeaderSearchMenuSF"),
);
const HeaderScraping = React.lazy(
    () => import("./Scraping/Components/HeaderScraping"),
);
const HeaderMakita = React.lazy(() => import("./Headers/HeaderMakita"));
const HeaderPidelo = React.lazy(() => import("./Headers/HeaderPidelo"));
const HeaderSearchKatya = React.lazy(
    () => import("./Headers/HeaderSearchKatya"),
);
const HeaderHuaillys = React.lazy(() => import("./Headers/HeaderHuaillys"));
const HeaderFirstClass = React.lazy(() => import("./Headers/HeaderFirstClass"));
const HeaderLaPetaca = React.lazy(() => import("./Headers/HeaderLaPetaca"));
const HeaderWebQuirurgica = React.lazy(
    () => import("./Headers/HeaderWebQuirurgica"),
);
const HeaderWebQuirurgica2 = React.lazy(
    () => import("./Headers/HeaderWebQuirurgica2"),
);
const HeaderFimesac = React.lazy(() => import("./Headers/HeaderFimesac"));
const HeaderNgs = React.lazy(() => import("./Headers/HeaderNgs"));
const HeaderRhino = React.lazy(() => import("./Headers/HeaderRhino"));
const HeaderLarBis = React.lazy(() => import("./Headers/HeaderLarBis"));

const Header = ({
    data,
    which,
    items,
    categorias,
    generals = [],
    cart,
    setCart,
    subTotal,
    igv,
    perception,
    totalPrice,
    pages,
    isUser,
    headerPosts,
    contacts,
    campaignTags = [],
}) => {
    const getHeader = () => {
        switch (which) {
            case "HeaderContact":
                return (
                    <HeaderContact
                        items={items}
                        generals={generals}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                    />
                );
            case "HeaderSearch":
                return (
                    <HeaderSearch
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                    />
                );
            case "HeaderSearchContact":
                return (
                    <HeaderSearchContact
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                    />
                );
            case "HeaderSearchB":
                return (
                    <HeaderSearchB
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderIbergruas":
                return (
                    <HeaderIbergruas
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderSearchKatya":
                return (
                    <HeaderSearchKatya
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderPidelo":
                return (
                    <HeaderPidelo
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderSearchDental":
                return (
                    <HeaderSearchDental
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderSearchPaani":
                return (
                    <HeaderSearchPaani
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderMakita":
                return (
                    <HeaderMakita
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderBananaLab":
                return (
                    <HeaderBananaLab
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderSearchMenu":
                return (
                    <HeaderSearchMenu
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                    />
                );
            case "HeaderSearchMenuSF":
                return (
                    <HeaderSearchMenuSF
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        headerPosts={headerPosts}
                        contacts={contacts}
                        generals={generals}
                    />
                );
            case "HeaderScraping":
                return (
                    <HeaderScraping
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                    />
                );
            case "HeaderSimple":
                return (
                    <HeaderSimple
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderHuaillys":
                return (
                    <HeaderHuaillys
                        data={data}
                        pages={pages}
                        generals={generals}
                    />
                );
            case "HeaderFirstClass":
                return (
                    <HeaderFirstClass
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderLaPetaca":
                return (
                    <HeaderLaPetaca
                        data={data}
                        items={items}
                        pages={pages}
                        generals={generals}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        isUser={isUser}
                    />
                );
            case "HeaderWebQuirurgica":
                return (
                    <HeaderWebQuirurgica
                        data={data}
                        items={items}
                        pages={pages}
                        generals={generals}
                        isUser={isUser}
                    />
                );
            case "HeaderWebQuirurgica2":
                return (
                    <HeaderWebQuirurgica2
                        data={data}
                        items={items}
                        pages={pages}
                        generals={generals}
                        isUser={isUser}
                    />
                );
            case "HeaderSticky":
                return (
                    <HeaderSticky
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderMiBalon":
                return (
                    <HeaderMiBalon
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderFimesac":
                return (
                    <HeaderFimesac
                        data={data}
                        pages={pages}
                        generals={generals}
                    />
                );
            case "HeaderNgs":
                return (
                    <HeaderNgs
                        data={data}
                        items={items}
                        pages={pages}
                        generals={generals}
                    />
                );
            case "HeaderTwenty":
                return (
                    <HeaderTwenty
                        data={data}
                        items={items}
                        cart={cart}
                        setCart={setCart}
                        subTotal={subTotal}
                        igv={igv}
                        perception={perception}
                        totalPrice={totalPrice}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
                    />
                );
            case "HeaderRhino":
                return (
                    <HeaderRhino
                        data={data}
                        items={items}
                        pages={pages}
                        generals={generals}
                    />
                );
            case "HeaderLarBis":
                return (
                    <HeaderLarBis
                        data={data}
                        items={items}
                        categorias={categorias}
                        cart={cart}
                        setCart={setCart}
                        pages={pages}
                        isUser={isUser}
                        generals={generals}
                        campaignTags={campaignTags}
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
    return getHeader();
};

export default Header;


