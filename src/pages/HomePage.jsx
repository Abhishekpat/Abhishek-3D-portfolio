import SEO from '../components/SEO';
import { Hero } from '../components';

const HomePage = () => {
    return (
        <>
            <SEO
                title="Abhishek Patil - Full Stack Developer | React & Node.js Expert"
                description="Abhishek Patil is a Full Stack Developer specializing in React.js, Node.js, MongoDB, and modern web technologies. Explore my portfolio of innovative web applications."
                canonical="/"
            />
            <Hero />
        </>
    );
};

export default HomePage;
