// Dependencies
import { useEffect } from "react";

// Components
import { MainNavigation } from "@kartverket/geonorge-web-components/MainNavigation";

function MainNavigationContainer() {
    useEffect(() => {
        MainNavigation.setup("main-navigation", {});
    }, []);
    return <main-navigation environment={import.meta.env.VITE_PUBLIC_ENVIRONMENT}></main-navigation>;
}

export default MainNavigationContainer;
