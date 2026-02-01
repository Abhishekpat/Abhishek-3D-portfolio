import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

import { Navbar, StarsCanvas, Footer } from "./components";
import { HomePage, AboutPage, ExperiencePage, ProjectsPage, EducationPage, AchievementsPage, ContactPage } from "./pages";

const App = () => {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <div className='relative z-0 min-h-screen w-full' style={{ backgroundColor: '#050816' }}>
          <Navbar />

          {/* Global Stars Background */}
          <div className='fixed inset-0 z-0' style={{ backgroundColor: '#050816' }}>
            <StarsCanvas />
          </div>

          <div className='relative z-10 pl-0 md:pl-24 lg:pl-32 min-h-screen'>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/experience" element={<ExperiencePage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/education" element={<EducationPage />} />
              <Route path="/achievements" element={<AchievementsPage />} />
              <Route path="/contact" element={<ContactPage />} />
            </Routes>
            <Footer />
          </div>
        </div>
      </BrowserRouter>
    </HelmetProvider>
  );
}

export default App;
