import SEO from '../components/SEO';
import { Education } from '../components';

const EducationPage = () => {
    return (
        <>
            <SEO
                title="Education - Abhishek Patil | Computer Engineering"
                description="Abhishek Patil's educational background in Computer Engineering. Learn about my academic journey and qualifications."
                canonical="/education"
            />
            <section className="pt-20">
                <h1 className="text-4xl font-bold text-white text-center mb-8">Education</h1>
            </section>
            <Education />
        </>
    );
};

export default EducationPage;
