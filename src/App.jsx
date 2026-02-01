import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

import { About, Contact, Experience, Feedbacks, Hero, Navbar, Works, StarsCanvas, Footer, Education } from "./components";
import SEO from "./components/SEO";

const App = () => {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <div className='relative z-0 min-h-screen w-full' style={{ backgroundColor: '#050816' }}>
          <SEO
            title="Abhishek Patil - Full Stack Developer | React & Node.js Expert"
            description="Abhishek Patil is a Full Stack Developer specializing in React.js, Node.js, MongoDB, and modern web technologies. Explore my portfolio of innovative web applications."
            canonical="/"
          />
          <Navbar />

          {/* Global Stars Background */}
          <div className='fixed inset-0 z-0' style={{ backgroundColor: '#050816' }}>
            <StarsCanvas />
          </div>

          <div className='relative z-10 pl-0 md:pl-24 lg:pl-32 min-h-screen'>
            <Hero />
            <About />
            <Experience />
            <Works />
            <Education />
            <Feedbacks />
            <Contact />
            <Footer />
          </div>
        </div>
      </BrowserRouter>
    </HelmetProvider>
  );
}

export default App;
