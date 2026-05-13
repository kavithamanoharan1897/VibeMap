import { useState, useEffect } from 'react';
import { Send, Mic, MicOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function VibeCommandBar({ onSubmit, theme = 'dark' }) {
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) {
      onSubmit(input);
      setInput('');
    }
  };

  const toggleRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser.");
      return;
    }
    
    if (!isRecording) {
      const recognition = new SpeechRecognition();
      recognition.interimResults = true; // Enable real-time transcription
      
      recognition.onstart = () => setIsRecording(true);
      
      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0].transcript)
          .join('');
        setInput(transcript);
      };
      
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);
      recognition.start();
    }
  };

  const isLight = theme === 'light';

  return (
    <motion.div 
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={`w-full max-w-4xl mx-auto ${isLight ? 'bg-white/90 border-gray-100' : 'bg-gray-900/60 border-gray-800'} backdrop-blur-3xl p-3 rounded-[32px] border shadow-[0_20px_50px_-10px_rgba(0,0,0,0.1)] flex items-center gap-3 px-6 z-[100]`}
    >
      <button 
        type="button"
        onClick={toggleRecording}
        className={`p-4 rounded-2xl transition-all ${isRecording ? 'bg-red-500 text-white animate-pulse' : isLight ? 'bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-gray-900' : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'}`}
      >
        <Mic className={`w-6 h-6 ${isRecording ? 'fill-current' : ''}`} />
      </button>

      <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-3">
        <input 
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your current vibe..."
          className={`flex-1 min-w-0 w-full bg-transparent border-none outline-none text-lg font-bold py-4 ${isLight ? 'text-gray-900 placeholder-gray-400' : 'text-white placeholder-gray-500'}`}
        />

        <button 
          type="submit"
          disabled={!input.trim()}
          className={`group flex items-center shrink-0 whitespace-nowrap gap-2 md:gap-3 px-5 md:px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] transition-all active:scale-95 ${
            isLight 
              ? 'bg-black text-white hover:bg-gray-800 disabled:bg-gray-100 disabled:text-gray-400' 
              : 'bg-purple-600 text-white hover:bg-purple-500 shadow-lg shadow-purple-500/20 disabled:bg-white/5 disabled:text-gray-600 disabled:shadow-none'
          }`}
        >
          <span>Go For It</span>
          <Send className="w-4 h-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
        </button>
      </form>
    </motion.div>
  );
}
