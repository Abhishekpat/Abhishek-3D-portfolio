import SEO from '../components/SEO';
import { About } from '../components';

const AboutPage = () => {
    return (
        <>
            <SEO
                title="About Abhishek Patil - Full Stack Developer Background"
                description="Learn about Abhishek Patil, a skilled Full Stack Developer with expertise in React.js, Node.js, and MongoDB. Discover my journey in web development."
                canonical="/about"
            />
            <section className="pt-20">
                <h1 className="text-4xl font-bold text-white text-center mb-8">About Me</h1>
            </section>
            <About />
        </>
    );
};

export default AboutPage;
