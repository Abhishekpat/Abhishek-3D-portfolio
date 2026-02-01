import SEO from '../components/SEO';
import { Experience } from '../components';

const ExperiencePage = () => {
    return (
        <>
            <SEO
                title="Work Experience - Abhishek Patil | TCS, Advizy, PowerPlantFoods"
                description="Explore Abhishek Patil's professional experience at TCS, Advizy.in, and PowerPlantFoods. Full Stack Developer with proven track record in React and Node.js."
                canonical="/experience"
            />
            <section className="pt-20">
                <h1 className="text-4xl font-bold text-white text-center mb-8">Work Experience</h1>
            </section>
            <Experience />
        </>
    );
};

export default ExperiencePage;
