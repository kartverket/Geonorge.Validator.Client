// eslint-disable-next-line
import { GeonorgeFooter } from "@kartverket/geonorge-web-components/GeonorgeFooter";

function Footer() {
    return (
        <geonorge-footer
            environment={import.meta.env.VITE_PUBLIC_ENVIRONMENT}
            version={import.meta.env.VITE_PUBLIC_BUILD_NUMBER}
        />
    );
}


export default Footer;
