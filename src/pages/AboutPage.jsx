import SEO from '../components/SEO';
import { About, Experience, Education } from '../components';

const AboutPage = () => {
    return (
        <>
            <SEO
                title="About Abhishek Patil - Skills, Experience & Background"
                description="Learn about Abhishek Patil's journey as a Full Stack Developer. Discover my skills in React, Node.js, MongoDB, and my professional experience at TCS and Advizy."
                canonical="/about"
            />
            <About />
            <Experience />
            <Education />
        </>
    );
};

export default AboutPage;
