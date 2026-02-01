import SEO from '../components/SEO';
import { Contact } from '../components';

const ContactPage = () => {
    return (
        <>
            <SEO
                title="Contact Abhishek Patil - Get in Touch"
                description="Want to work with Abhishek Patil? Get in touch for web development projects, collaborations, or any inquiries. Full Stack Developer available for hire."
                canonical="/contact"
            />
            <Contact />
        </>
    );
};

export default ContactPage;
