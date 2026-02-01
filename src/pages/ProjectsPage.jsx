import SEO from '../components/SEO';
import { Works } from '../components';

const ProjectsPage = () => {
    return (
        <>
            <SEO
                title="Projects by Abhishek Patil - Web Development Portfolio"
                description="Explore Abhishek Patil's portfolio of web development projects including Health AI platform, Blood Donation system, and Secure Chat Application."
                canonical="/projects"
            />
            <section className="pt-20">
                <h1 className="text-4xl font-bold text-white text-center mb-8">My Projects</h1>
            </section>
            <Works />
        </>
    );
};

export default ProjectsPage;
