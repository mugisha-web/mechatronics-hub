
import React from 'react';
import { Cog, Cpu, Zap, Radio, Boxes, ChevronRight } from 'lucide-react';
import { Gears } from './Gears';

interface LandingPageProps {
  onLogin: () => void;
  onRegister: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLogin, onRegister }) => {
  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden">
      {/* Video Background Layer */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1531746790731-6c087fecd05a?auto=format&fit=crop&q=80&w=2000" 
          className="w-full h-full object-cover opacity-30" 
          alt="Engineering background" 
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 opacity-90"></div>
      </div>

      {/* Animated Elements */}
      <Gears className="absolute top-10 right-20 scale-150" />
      <Gears className="absolute bottom-10 left-10 opacity-10" />

      {/* Content */}
      <main className="relative z-10 max-w-6xl w-full px-6 flex flex-col items-center text-center">
        <div className="inline-flex items-center space-x-2 bg-blue-500/10 border border-blue-500/20 px-4 py-1 rounded-full mb-8">
          <Zap className="w-4 h-4 text-blue-400" />
          <span className="text-xs font-bold tracking-widest text-blue-400 uppercase">Innovation Hub v2.0</span>
        </div>
        
        <h1 className="text-6xl md:text-8xl font-bold font-heading mb-6 tracking-tight">
          MECHATRONICS <span className="text-blue-500">HUB</span>
        </h1>
        
        <p className="text-xl md:text-2xl text-slate-400 max-w-3xl mb-12 leading-relaxed">
          The nexus of robotics, electronics, and mechanical design. Manage projects, track attendance, and build the future of automation.
        </p>

        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-6">
          <button 
            onClick={onLogin}
            className="group relative px-10 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg transition-all transform hover:-translate-y-1 hover:shadow-2xl flex items-center"
          >
            Access Terminal
            <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          <button 
            onClick={onRegister}
            className="px-10 py-4 glass text-white hover:bg-white/10 rounded-xl font-bold text-lg transition-all"
          >
            Join the Hub
          </button>
        </div>

        {/* Feature Icons */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mt-24">
          {[
            { icon: Cog, label: "Mechanical" },
            { icon: Cpu, label: "Electronics" },
            { icon: Radio, label: "Control Systems" },
            { icon: Boxes, label: "Fabrication" },
            { icon: Zap, label: "Automation" }
          ].map((feature, i) => (
            <div key={i} className="flex flex-col items-center group cursor-default">
              <div className="p-4 rounded-2xl bg-slate-800/50 border border-slate-700 group-hover:border-blue-500/50 group-hover:bg-blue-500/5 transition-all mb-3 transform group-hover:scale-110">
                <feature.icon className="w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors" />
              </div>
              <span className="text-sm font-medium text-slate-500 group-hover:text-slate-300">{feature.label}</span>
            </div>
          ))}
        </div>
      </main>

      {/* Floating Particle/Line decoration */}
      <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
    </div>
  );
};

export default LandingPage;
