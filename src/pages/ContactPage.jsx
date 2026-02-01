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
            <section className="pt-20">
                <h1 className="text-4xl font-bold text-white text-center mb-8">Contact Me</h1>
            </section>
            <Contact />
        </>
    );
};

export default ContactPage;
