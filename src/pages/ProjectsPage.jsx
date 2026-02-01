import SEO from '../components/SEO';
import { Works, Feedbacks } from '../components';

const ProjectsPage = () => {
    return (
        <>
            <SEO
                title="Projects by Abhishek Patil - Web Development Portfolio"
                description="Explore Abhishek Patil's portfolio of web development projects including AI healthcare platforms, real-time chat applications, and innovative React solutions."
                canonical="/projects"
            />
            <Works />
            <Feedbacks />
        </>
    );
};

export default ProjectsPage;
