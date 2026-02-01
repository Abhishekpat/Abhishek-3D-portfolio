import SEO from '../components/SEO';
import { Feedbacks } from '../components';

const AchievementsPage = () => {
    return (
        <>
            <SEO
                title="Achievements & Testimonials - Abhishek Patil"
                description="View testimonials and achievements from Abhishek Patil's career as a Full Stack Developer. See what clients and colleagues say about my work."
                canonical="/achievements"
            />
            <section className="pt-20">
                <h1 className="text-4xl font-bold text-white text-center mb-8">Achievements & Testimonials</h1>
            </section>
            <Feedbacks />
        </>
    );
};

export default AchievementsPage;
