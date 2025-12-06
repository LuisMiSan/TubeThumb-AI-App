
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { 
  Layout, 
  Plus, 
  Image as ImageIcon, 
  Type, 
  Download, 
  Save, 
  Loader2, 
  Wand2, 
  LogOut,
  Trash2,
  Undo,
  Redo, 
  Layers,
  Sparkles,
  Maximize,
  ZoomIn,
  Move,
  Video,
  Mic,
  MicOff,
  MessageSquare,
  BrainCircuit,
  Film,
  Lightbulb,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  ArrowUp,
  ArrowDown
} from 'lucide-react';

// --- Types ---
interface Project {
  id: string;
  title: string;
  thumbnailUrl?: string;
  jsonState?: any;
  updatedAt: string;
}

// --- Audio Utils for Live API ---
function base64ToFloat32Array(base64: string): Float32Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for(let i=0; i<int16.length; i++) {
    float32[i] = int16[i] / 32768.0;
  }
  return float32;
}

function float32ToPCM16(float32: Float32Array): ArrayBuffer {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    let s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return int16.buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// --- Services (Mocking Backend) ---
const STORAGE_KEY = 'tubethumb_projects';

const ProjectService = {
  getAll: (): Project[] => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  },
  save: (project: Project) => {
    const projects = ProjectService.getAll();
    const index = projects.findIndex(p => p.id === project.id);
    if (index >= 0) {
      projects[index] = project;
    } else {
      projects.unshift(project);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  },
  delete: (id: string) => {
    const projects = ProjectService.getAll().filter(p => p.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }
};

// --- Hooks ---

// Load Fabric.js from CDN dynamically
function useFabric() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if ((window as any).fabric) {
      setIsLoaded(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/fabric.js/5.3.1/fabric.min.js";
    script.onload = () => setIsLoaded(true);
    document.body.appendChild(script);
  }, []);

  return isLoaded;
}

// --- Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, title = '' }: any) => {
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-2 text-sm";
  const variants = {
    primary: "bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-900/20",
    secondary: "bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700",
    ghost: "bg-transparent hover:bg-gray-800 text-gray-400 hover:text-white",
    outline: "bg-transparent border border-gray-600 text-gray-300 hover:border-gray-400 hover:text-white",
    accent: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20"
  };
  
  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      title={title}
      className={`${baseStyle} ${(variants as any)[variant]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

const Navbar = ({ onNavigate, currentView }: any) => (
  <nav className="h-16 border-b border-gray-800 bg-gray-950 flex items-center justify-between px-6">
    <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('dashboard')}>
      <div className="w-8 h-8 bg-gradient-to-br from-red-600 to-orange-600 rounded-lg flex items-center justify-center">
        <Layout className="w-5 h-5 text-white" />
      </div>
      <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
        TubeThumb AI
      </h1>
    </div>
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2 px-3 py-1 bg-gray-900 rounded-full border border-gray-800">
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
        <span className="text-xs text-gray-400">System Online</span>
      </div>
      <Button variant="ghost" onClick={() => alert("Simulated Logout")}>
        <LogOut className="w-4 h-4" />
      </Button>
    </div>
  </nav>
);

const Dashboard = ({ onOpenProject, onNewProject }: any) => {
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    setProjects(ProjectService.getAll());
  }, []);

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this project?')) {
      ProjectService.delete(id);
      setProjects(ProjectService.getAll());
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white mb-1">My Thumbnails</h2>
          <p className="text-gray-400">Manage and edit your YouTube assets</p>
        </div>
        <Button onClick={onNewProject}>
          <Plus className="w-4 h-4" /> New Project
        </Button>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-gray-800 rounded-xl bg-gray-900/50">
          <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Layers className="w-8 h-8 text-gray-500" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No projects yet</h3>
          <p className="text-gray-400 mb-6">Start by creating your first AI-generated thumbnail</p>
          <Button onClick={onNewProject}>Create Now</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div 
              key={project.id} 
              onClick={() => onOpenProject(project)}
              className="group bg-gray-900 border border-gray-800 rounded-xl overflow-hidden hover:border-red-500/50 transition-all cursor-pointer hover:shadow-2xl hover:shadow-red-900/10"
            >
              <div className="aspect-video bg-gray-950 relative overflow-hidden">
                {project.thumbnailUrl ? (
                  <img src={project.thumbnailUrl} alt={project.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-700">
                    <ImageIcon className="w-12 h-12 opacity-20" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <span className="text-white font-medium">Edit Project</span>
                </div>
              </div>
              <div className="p-4 flex justify-between items-center">
                <div>
                  <h3 className="font-medium text-white truncate max-w-[200px]">{project.title}</h3>
                  <p className="text-xs text-gray-500">Edited {new Date(project.updatedAt).toLocaleDateString()}</p>
                </div>
                <button 
                  onClick={(e) => handleDelete(e, project.id)}
                  className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const LiveAssistant = ({ active, onToggle }: { active: boolean, onToggle: () => void }) => {
  const [status, setStatus] = useState('idle');
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (active) {
      startSession();
    } else {
      stopSession();
    }
    return () => stopSession();
  }, [active]);

  const startSession = async () => {
    setStatus('connecting');
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 16000});
      audioContextRef.current = audioContext;

      // Input Stream (Mic -> Model)
      const source = audioContext.createMediaStreamSource(stream);
      const scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1);
      
      scriptProcessor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        // Convert to PCM16
        const pcm16 = float32ToPCM16(inputData);
        const base64 = arrayBufferToBase64(pcm16);
        
        sessionPromise.then((session) => {
          session.sendRealtimeInput({
            media: {
              mimeType: 'audio/pcm;rate=16000',
              data: base64
            },
            mimeType: 'audio/pcm;rate=16000' // Redundant but safe
          });
        });
      };

      source.connect(scriptProcessor);
      scriptProcessor.connect(audioContext.destination);

      // Output Context (Model -> Speakers)
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
      let nextStartTime = 0;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => setStatus('active'),
          onmessage: async (msg: LiveServerMessage) => {
            const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audioData) {
              const float32 = base64ToFloat32Array(audioData);
              const buffer = outputCtx.createBuffer(1, float32.length, 24000);
              buffer.getChannelData(0).set(float32);
              
              const source = outputCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(outputCtx.destination);
              
              const now = outputCtx.currentTime;
              nextStartTime = Math.max(nextStartTime, now);
              source.start(nextStartTime);
              nextStartTime += buffer.duration;
            }
          },
          onclose: () => setStatus('idle'),
          onerror: (err) => console.error(err)
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: 'You are a helpful creative assistant for a YouTube Thumbnail editor app. Speak Spanish if addressed in Spanish.',
        }
      });
      
      sessionRef.current = { close: () => sessionPromise.then(s => s.close()) };

    } catch (e) {
      console.error(e);
      setStatus('error');
      setTimeout(() => onToggle(), 1000);
    }
  };

  const stopSession = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setStatus('idle');
  };

  if (!active) return (
    <button 
      onClick={onToggle}
      className="fixed bottom-6 right-6 w-14 h-14 bg-red-600 rounded-full shadow-xl flex items-center justify-center text-white hover:bg-red-700 hover:scale-105 transition-all z-50"
      title="Start Voice Assistant"
    >
      <Mic className="w-6 h-6" />
    </button>
  );

  return (
    <div className="fixed bottom-6 right-6 w-72 bg-gray-900 border border-red-500/50 rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col animate-in slide-in-from-bottom-10">
      <div className="p-4 flex items-center justify-between bg-red-600/10 border-b border-red-500/20">
         <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${status === 'active' ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`}></span>
            <span className="font-semibold text-sm">Gemini Live</span>
         </div>
         <button onClick={onToggle} className="text-gray-400 hover:text-white">
           <MicOff className="w-4 h-4" />
         </button>
      </div>
      <div className="p-6 flex flex-col items-center justify-center gap-4 min-h-[140px]">
         {status === 'connecting' && <Loader2 className="w-8 h-8 animate-spin text-red-500"/>}
         {status === 'active' && (
           <div className="flex gap-1 items-end h-8">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="w-2 bg-red-500 rounded-full animate-bounce" style={{ height: `${Math.random() * 100}%`, animationDelay: `${i*0.1}s` }}></div>
              ))}
           </div>
         )}
         <p className="text-xs text-gray-400 text-center">
           {status === 'active' ? "Listening..." : "Connecting..."}
         </p>
      </div>
    </div>
  );
};

const Editor = ({ project, onSave, onClose }: any) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<any>(null);
  const fabricLoaded = useFabric();
  const [activeObject, setActiveObject] = useState<any>(null);
  
  // Tab State: 'create' | 'video' | 'chat' | 'assets'
  const [activeTab, setActiveTab] = useState('create');
  
  // Local state for immediate preview updates
  const [previewImage, setPreviewImage] = useState<string | undefined>(project.thumbnailUrl);

  // History State (Undo/Redo)
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isHistoryLocked = useRef(false);

  // AI Generation State
  const [prompt, setPrompt] = useState('');
  const [genModelType, setGenModelType] = useState<'fast' | 'pro'>('fast');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [resolution, setResolution] = useState('1K');
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');

  // Video Generation State (Veo)
  const [veoStatus, setVeoStatus] = useState<'idle'|'generating'|'done'|'error'>('idle');
  const [veoUrl, setVeoUrl] = useState<string | null>(null);

  // Chat/Analyze State
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: 'user'|'model', text: string}[]>([]);
  const [thinkingMode, setThinkingMode] = useState(false);
  const [isThinking, setIsThinking] = useState(false);

  // Live Assistant State
  const [liveActive, setLiveActive] = useState(false);

  // Project State
  const [title, setTitle] = useState(project.title);

  // Sync prop changes to local preview if they come from outside
  useEffect(() => {
    setPreviewImage(project.thumbnailUrl);
  }, [project.thumbnailUrl]);

  useEffect(() => {
    if (!fabricLoaded || !canvasRef.current || !containerRef.current) return;

    // Initialize Fabric Canvas
    const canvas = new (window as any).fabric.Canvas(canvasRef.current, {
      height: 720,
      width: 1280,
      backgroundColor: '#1a1a1a',
      preserveObjectStacking: true,
      selection: true,
    });

    setFabricCanvas(canvas);

    // --- ZOOM & PAN LOGIC ---
    canvas.on('mouse:wheel', function(opt: any) {
      const delta = opt.e.deltaY;
      let zoom = canvas.getZoom();
      zoom *= 0.999 ** delta;
      if (zoom > 5) zoom = 5;
      if (zoom < 0.1) zoom = 0.1;
      canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom);
      opt.e.preventDefault();
      opt.e.stopPropagation();
    });

    let isDragging = false;
    let lastPosX = 0;
    let lastPosY = 0;

    canvas.on('mouse:down', function(opt: any) {
      const evt = opt.e;
      if (evt.altKey === true) {
        isDragging = true;
        canvas.selection = false;
        lastPosX = evt.clientX;
        lastPosY = evt.clientY;
      }
    });

    canvas.on('mouse:move', function(opt: any) {
      if (isDragging) {
        const e = opt.e;
        const vpt = canvas.viewportTransform;
        vpt[4] += e.clientX - lastPosX;
        vpt[5] += e.clientY - lastPosY;
        canvas.requestRenderAll();
        lastPosX = e.clientX;
        lastPosY = e.clientY;
      }
    });

    canvas.on('mouse:up', function(opt: any) {
      canvas.setViewportTransform(canvas.viewportTransform);
      isDragging = false;
      canvas.selection = true;
    });

    const fitToScreen = () => {
      if (!containerRef.current) return;
      const containerWidth = containerRef.current.clientWidth - 64; 
      const containerHeight = containerRef.current.clientHeight - 64;
      const scaleX = containerWidth / 1280;
      const scaleY = containerHeight / 720;
      const scale = Math.min(scaleX, scaleY);
      
      const centerX = (containerRef.current.clientWidth - (1280 * scale)) / 2;
      const centerY = (containerRef.current.clientHeight - (720 * scale)) / 2;

      canvas.setZoom(scale);
      canvas.absolutePan({ x: -centerX / scale, y: -centerY / scale });
    };

    if (project.jsonState) {
      canvas.loadFromJSON(project.jsonState, () => {
        canvas.renderAll();
        fitToScreen(); 
        saveHistory(canvas); 
      });
    } else {
      saveHistory(canvas); 
      fitToScreen();
    }

    const handleModification = () => {
       if(!isHistoryLocked.current) saveHistory(canvas);
    };

    canvas.on('object:modified', handleModification);
    canvas.on('object:added', handleModification);
    canvas.on('object:removed', handleModification);
    canvas.on('selection:created', (e: any) => setActiveObject(e.selected[0]));
    canvas.on('selection:updated', (e: any) => setActiveObject(e.selected[0]));
    canvas.on('selection:cleared', () => setActiveObject(null));

    return () => {
      canvas.dispose();
    };
  }, [fabricLoaded]);

  const fitView = () => {
    if(!fabricCanvas || !containerRef.current) return;
      const containerWidth = containerRef.current.clientWidth - 64;
      const containerHeight = containerRef.current.clientHeight - 64;
      const scaleX = containerWidth / 1280;
      const scaleY = containerHeight / 720;
      const scale = Math.min(scaleX, scaleY);
      const centerX = (containerRef.current.clientWidth - (1280 * scale)) / 2;
      const centerY = (containerRef.current.clientHeight - (720 * scale)) / 2;

      fabricCanvas.setZoom(scale);
      fabricCanvas.absolutePan({ x: -centerX / scale, y: -centerY / scale });
      fabricCanvas.requestRenderAll();
  };

  // --- History Logic ---

  const saveHistory = (canvas: any) => {
    if (!canvas) return;
    const json = JSON.stringify(canvas.toJSON());
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(json);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const undo = () => {
    if (historyIndex > 0 && fabricCanvas) {
      isHistoryLocked.current = true;
      const prevIndex = historyIndex - 1;
      const prevState = JSON.parse(history[prevIndex]);
      fabricCanvas.loadFromJSON(prevState, () => {
        fabricCanvas.renderAll();
        setHistoryIndex(prevIndex);
        isHistoryLocked.current = false;
      });
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1 && fabricCanvas) {
      isHistoryLocked.current = true;
      const nextIndex = historyIndex + 1;
      const nextState = JSON.parse(history[nextIndex]);
      fabricCanvas.loadFromJSON(nextState, () => {
        fabricCanvas.renderAll();
        setHistoryIndex(nextIndex);
        isHistoryLocked.current = false;
      });
    }
  };

  const updateObjectProperty = (key: string, value: any) => {
    if (!fabricCanvas || !activeObject) return;
    activeObject.set(key, value);
    fabricCanvas.renderAll();
    saveHistory(fabricCanvas);
    setActiveObject(activeObject); 
  };

  const bringForward = () => {
    if (!fabricCanvas || !activeObject) return;
    fabricCanvas.bringForward(activeObject);
    fabricCanvas.renderAll();
    saveHistory(fabricCanvas);
  }

  const sendBackwards = () => {
    if (!fabricCanvas || !activeObject) return;
    fabricCanvas.sendBackwards(activeObject);
    fabricCanvas.renderAll();
    saveHistory(fabricCanvas);
  }

  // --- AI Actions ---

  const getCanvasBase64 = () => {
    if (!fabricCanvas) return '';
    const currentZoom = fabricCanvas.getZoom();
    const currentVpt = fabricCanvas.viewportTransform;
    fabricCanvas.setZoom(1);
    fabricCanvas.absolutePan({ x: 0, y: 0 });
    const data = fabricCanvas.toDataURL({ format: 'jpeg', quality: 0.8 }).split(',')[1];
    fabricCanvas.setZoom(currentZoom);
    fabricCanvas.setViewportTransform(currentVpt);
    return data;
  };

  const handleGenerateImage = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    setLoadingMsg('Starting AI engine...');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let model = 'gemini-2.5-flash-image';
      let config: any = {};
      let contents: any = {};

      if (genModelType === 'pro') {
        // High Quality Generation
        model = 'gemini-3-pro-image-preview';
        setLoadingMsg('Generating High-Res Image...');
        config = {
          imageConfig: {
            aspectRatio: aspectRatio,
            imageSize: resolution
          }
        };
        contents = { parts: [{ text: prompt }] };
      } else {
        // Edit / Fast Mode
        setLoadingMsg('Applying edits...');
        model = 'gemini-2.5-flash-image';
        
        if (fabricCanvas && fabricCanvas.getObjects().length > 0) {
            contents = {
                parts: [
                  { inlineData: { mimeType: 'image/jpeg', data: getCanvasBase64() } },
                  { text: prompt }
                ]
            };
        } else {
            contents = { parts: [{ text: prompt }] };
        }
      }

      const response = await ai.models.generateContent({
        model: model,
        contents: contents,
        config: config
      });

      setLoadingMsg('Processing result...');
      let imageUrl = null;
      
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            let mimeType = part.inlineData.mimeType || 'image/png';
            if(mimeType === 'application/octet-stream') mimeType = 'image/png';
            imageUrl = `data:${mimeType};base64,${part.inlineData.data}`;
            break;
          }
        }
      }

      if (imageUrl && fabricCanvas) {
         (window as any).fabric.Image.fromURL(imageUrl, (img: any) => {
            const canvasWidth = 1280;
            const canvasHeight = 720;
            const imgWidth = img.width || 1;
            const imgHeight = img.height || 1;
            
            let scale = Math.max(canvasWidth / imgWidth, canvasHeight / imgHeight);
            
            if (genModelType === 'pro') {
               scale = Math.min(canvasWidth / imgWidth, canvasHeight / imgHeight) * 0.9; 
            }

            img.set({
              scaleX: scale,
              scaleY: scale,
              originX: 'center',
              originY: 'center',
              left: 640,
              top: 360
            });
            fabricCanvas.add(img);
            if (genModelType === 'pro') fabricCanvas.sendToBack(img);
            else fabricCanvas.setActiveObject(img);
            
            fabricCanvas.renderAll();
            saveHistory(fabricCanvas); 
         }, { crossOrigin: 'anonymous' });
      } else {
        alert("No image returned. Try a different prompt.");
      }
    } catch (error) {
      console.error(error);
      alert("Generation failed.");
    } finally {
      setIsGenerating(false);
      setLoadingMsg('');
    }
  };

  const handleVeoGeneration = async () => {
    const hasKey = await (window as any).aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await (window as any).aistudio.openSelectKey();
      return; 
    }

    if (!prompt) return;
    setVeoStatus('generating');
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
      const imageBase64 = getCanvasBase64();
      
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        image: {
          imageBytes: imageBase64,
          mimeType: 'image/jpeg',
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: aspectRatio === '9:16' ? '9:16' : '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({operation: operation});
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        setVeoUrl(`${downloadLink}&key=${process.env.API_KEY}`);
        setVeoStatus('done');
      } else {
        setVeoStatus('error');
      }

    } catch (err) {
      console.error(err);
      setVeoStatus('error');
    }
  };

  const handleAnalyzeChat = async () => {
    if (!chatInput) return;
    const userMsg = chatInput;
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setIsThinking(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const imageBase64 = getCanvasBase64();
      
      const config: any = {};
      let model = 'gemini-3-pro-preview';
      
      if (thinkingMode) {
        config.thinkingConfig = { thinkingBudget: 32768 };
      }

      const response = await ai.models.generateContent({
        model: model,
        contents: {
          parts: [
            { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
            { text: userMsg }
          ]
        },
        config: config
      });

      setChatHistory(prev => [...prev, { role: 'model', text: response.text || 'No response.' }]);

    } catch (err) {
      console.error(err);
      setChatHistory(prev => [...prev, { role: 'model', text: 'Error analyzing image.' }]);
    } finally {
      setIsThinking(false);
    }
  };

  // --- UI Helpers ---

  const addText = () => {
    if (!fabricCanvas) return;
    const text = new (window as any).fabric.IText('CLICKBAIT', {
      left: 640,
      top: 360,
      originX: 'center',
      originY: 'center',
      fontFamily: 'Impact',
      fill: '#ffffff',
      stroke: '#000000',
      strokeWidth: 2,
      fontSize: 100,
      shadow: new (window as any).fabric.Shadow({ color: 'black', blur: 20, offsetX: 5, offsetY: 5 })
    });
    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    saveHistory(fabricCanvas);
  };

  const handleImageUpload = (e: any) => {
    const file = e.target.files[0];
    if (!file || !fabricCanvas) return;
    const fileInput = e.target;
    const reader = new FileReader();
    reader.onload = (f) => {
      const data = f.target?.result as string;
      const imgElement = document.createElement('img');
      imgElement.src = data;
      imgElement.onload = () => {
         const fabricImage = new (window as any).fabric.Image(imgElement);
         const scale = Math.max(1280 / (fabricImage.width || 1), 720 / (fabricImage.height || 1));
         fabricImage.set({
           left: 640,
           top: 360,
           originX: 'center',
           originY: 'center',
           scaleX: scale,
           scaleY: scale
         });
         fabricCanvas.add(fabricImage);
         fabricCanvas.setActiveObject(fabricImage);
         fabricCanvas.renderAll();
         saveHistory(fabricCanvas);
         fileInput.value = '';
      };
    };
    reader.readAsDataURL(file);
  };

  const saveProject = () => {
    if (!fabricCanvas) return;
    const dataUrl = fabricCanvas.toDataURL({ format: 'jpeg', quality: 0.8, multiplier: 0.5 });
    const jsonState = fabricCanvas.toJSON();
    setPreviewImage(dataUrl);
    const updatedProject: Project = {
      ...project,
      title,
      thumbnailUrl: dataUrl,
      jsonState: jsonState,
      updatedAt: new Date().toISOString()
    };
    onSave(updatedProject);
  };

  const download = () => {
    if (!fabricCanvas) return;
    const currentZoom = fabricCanvas.getZoom();
    const currentVpt = fabricCanvas.viewportTransform;
    fabricCanvas.setZoom(1);
    fabricCanvas.absolutePan({ x: 0, y: 0 });
    const dataURL = fabricCanvas.toDataURL({ format: 'png', quality: 1, multiplier: 1 });
    fabricCanvas.setZoom(currentZoom);
    fabricCanvas.setViewportTransform(currentVpt);

    const link = document.createElement('a');
    link.download = `${title.replace(/\s+/g, '-').toLowerCase()}.png`;
    link.href = dataURL;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!fabricLoaded) return (
    <div className="flex h-screen items-center justify-center bg-gray-950 text-white flex-col gap-4">
      <Loader2 className="w-10 h-10 animate-spin text-red-500" />
      <p>Loading Creative Engine...</p>
    </div>
  );

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-100 overflow-hidden">
      {/* Editor Header */}
      <div className="h-16 border-b border-gray-800 bg-gray-900 flex items-center justify-between px-6 z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onClose}><LogOut className="w-4 h-4 mr-2"/> Exit</Button>
          <div className="h-6 w-px bg-gray-700 mx-2"></div>
          <div className="flex gap-1">
             <Button variant="ghost" onClick={undo} disabled={historyIndex <= 0}><Undo className="w-4 h-4"/></Button>
             <Button variant="ghost" onClick={redo} disabled={historyIndex >= history.length - 1}><Redo className="w-4 h-4"/></Button>
          </div>
          <div className="h-6 w-px bg-gray-700 mx-2"></div>
          <input 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-transparent border-none text-lg font-medium focus:ring-0 text-white placeholder-gray-500"
            placeholder="Untitled Project"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={saveProject}><Save className="w-4 h-4 mr-2"/> Save</Button>
          <Button onClick={download}><Download className="w-4 h-4 mr-2"/> Export</Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR TABS */}
        <div className="w-16 bg-gray-950 border-r border-gray-800 flex flex-col items-center py-4 gap-4 shrink-0 z-20">
            <button onClick={() => setActiveTab('create')} className={`p-3 rounded-xl transition-all ${activeTab === 'create' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-500 hover:text-white hover:bg-gray-800'}`}>
               <Wand2 className="w-6 h-6"/>
            </button>
            <button onClick={() => setActiveTab('video')} className={`p-3 rounded-xl transition-all ${activeTab === 'video' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-500 hover:text-white hover:bg-gray-800'}`}>
               <Video className="w-6 h-6"/>
            </button>
            <button onClick={() => setActiveTab('chat')} className={`p-3 rounded-xl transition-all ${activeTab === 'chat' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-500 hover:text-white hover:bg-gray-800'}`}>
               <MessageSquare className="w-6 h-6"/>
            </button>
        </div>

        {/* LEFT TOOLBAR CONTENT */}
        <div className="w-80 bg-gray-900 border-r border-gray-800 p-5 flex flex-col gap-6 overflow-y-auto z-10 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-gray-700 shrink-0">
          
          {/* TAB: CREATE */}
          {activeTab === 'create' && (
            <div className="space-y-6 animate-in slide-in-from-left-5 fade-in">
              <div>
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Generator</h3>
                <textarea 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your image or edit..."
                  className="w-full h-24 bg-gray-950 border border-gray-700 rounded-lg p-3 text-sm text-gray-200 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-none mb-4"
                />
                
                {/* Suggestions / Sugerencias */}
                <div className="mb-4">
                   <div className="flex items-center gap-1 mb-2">
                     <Lightbulb className="w-3 h-3 text-yellow-500"/>
                     <span className="text-xs font-bold text-gray-400">Sugerencias</span>
                   </div>
                   <div className="flex flex-wrap gap-2">
                      {['Filtro Retro', 'Estilo Cyberpunk', 'Fondo Minimalista', 'Texto Neón', 'Colores Vivos', 'Cielo Dramático'].map(tag => (
                        <button 
                          key={tag}
                          onClick={() => setPrompt(tag)}
                          className="text-[10px] bg-gray-800 hover:bg-gray-700 text-gray-300 px-2 py-1 rounded-full border border-gray-700 transition-colors"
                        >
                          {tag}
                        </button>
                      ))}
                   </div>
                </div>

                {/* Model Toggle */}
                <div className="flex bg-gray-950 p-1 rounded-lg mb-4">
                   <button 
                     onClick={() => setGenModelType('fast')}
                     className={`flex-1 text-xs py-2 rounded-md transition-all ${genModelType === 'fast' ? 'bg-gray-800 text-white font-bold' : 'text-gray-500'}`}
                   >
                     Flash (Edit)
                   </button>
                   <button 
                     onClick={() => setGenModelType('pro')}
                     className={`flex-1 text-xs py-2 rounded-md transition-all ${genModelType === 'pro' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-500'}`}
                   >
                     Pro (High Res)
                   </button>
                </div>

                {/* Pro Options */}
                {genModelType === 'pro' && (
                  <div className="space-y-3 mb-4 p-3 bg-gray-950/50 rounded-lg border border-gray-800">
                    <div>
                      <label className="text-xs text-gray-500 block mb-1">Aspect Ratio</label>
                      <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded p-1 text-xs">
                         <option value="16:9">16:9 (Landscape)</option>
                         <option value="9:16">9:16 (Portrait)</option>
                         <option value="1:1">1:1 (Square)</option>
                         <option value="4:3">4:3</option>
                         <option value="3:4">3:4</option>
                         <option value="3:2">3:2 (Classic)</option>
                         <option value="2:3">2:3</option>
                         <option value="21:9">21:9 (Ultrawide)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 block mb-1">Resolution</label>
                      <select value={resolution} onChange={(e) => setResolution(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded p-1 text-xs">
                         <option value="1K">1K</option>
                         <option value="2K">2K</option>
                         <option value="4K">4K</option>
                      </select>
                    </div>
                  </div>
                )}

                <Button 
                  onClick={handleGenerateImage} 
                  disabled={isGenerating || !prompt}
                  variant={genModelType === 'pro' ? 'accent' : 'primary'}
                  className="w-full"
                >
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin"/> : (genModelType === 'pro' ? "Generate (Pro)" : "Generate / Edit")}
                </Button>
              </div>

              <div className="h-px bg-gray-800" />
              
              <div>
                 <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Manual Tools</h3>
                 <div className="grid grid-cols-2 gap-3">
                   <Button variant="outline" className="h-16 flex-col gap-1" onClick={addText}>
                     <Type className="w-5 h-5" />
                     <span className="text-xs">Text</span>
                   </Button>
                   <label className="cursor-pointer">
                     <div className="h-16 border border-gray-600 rounded-lg flex flex-col items-center justify-center hover:bg-gray-800 hover:border-gray-400 hover:text-white text-gray-300 transition-all gap-1">
                       <ImageIcon className="w-5 h-5" />
                       <span className="text-xs font-medium">Upload</span>
                     </div>
                     <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                   </label>
                 </div>
              </div>

               {/* Properties Panel */}
              {activeObject && (
                <div className="bg-gray-800/50 p-3 rounded-xl border border-gray-700 space-y-3 mt-4 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex justify-between items-center pb-2 border-b border-gray-700">
                    <span className="text-xs font-bold text-gray-400">LAYER PROPERTIES</span>
                    <button onClick={() => {
                      fabricCanvas.remove(activeObject);
                      fabricCanvas.discardActiveObject();
                      fabricCanvas.renderAll();
                      saveHistory(fabricCanvas);
                    }} className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4"/></button>
                  </div>

                  {/* Layer ordering controls */}
                  <div className="flex gap-2">
                    <button onClick={bringForward} title="Bring Forward" className="flex-1 bg-gray-900 border border-gray-700 rounded p-1 hover:bg-gray-700 flex justify-center text-gray-400 hover:text-white">
                      <ArrowUp className="w-4 h-4"/>
                    </button>
                    <button onClick={sendBackwards} title="Send Backward" className="flex-1 bg-gray-900 border border-gray-700 rounded p-1 hover:bg-gray-700 flex justify-center text-gray-400 hover:text-white">
                      <ArrowDown className="w-4 h-4"/>
                    </button>
                  </div>
                  
                  {activeObject.type === 'i-text' ? (
                    <div className="space-y-3">
                      {/* Content Edit */}
                      <div>
                        <label className="text-[10px] text-gray-500 mb-1 block">Content</label>
                        <textarea
                          rows={2}
                          value={activeObject.text}
                          onChange={(e) => updateObjectProperty('text', e.target.value)}
                          className="w-full bg-gray-900 border border-gray-700 rounded p-1 text-xs focus:ring-1 focus:ring-red-500 outline-none resize-none"
                        />
                      </div>

                      {/* Font & Size */}
                      <div className="grid grid-cols-2 gap-2">
                          <div>
                             <label className="text-[10px] text-gray-500 mb-1 block">Font</label>
                             <select 
                              className="w-full bg-gray-900 border border-gray-700 rounded p-1 text-xs focus:ring-1 focus:ring-red-500 outline-none"
                              onChange={(e) => updateObjectProperty('fontFamily', e.target.value)}
                              value={activeObject.fontFamily}
                            >
                              <option value="Impact">Impact</option>
                              <option value="Arial">Arial</option>
                              <option value="Verdana">Verdana</option>
                              <option value="Times New Roman">Times</option>
                              <option value="Courier New">Courier</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] text-gray-500 mb-1 block">Size</label>
                            <input 
                              type="number" 
                              value={activeObject.fontSize}
                              onChange={(e) => updateObjectProperty('fontSize', parseInt(e.target.value))}
                              className="w-full bg-gray-900 border border-gray-700 rounded p-1 text-xs focus:ring-1 focus:ring-red-500 outline-none"
                            />
                          </div>
                      </div>

                      {/* Text Color & Stroke Color */}
                      <div className="flex gap-2 items-center">
                          <div className="flex-1">
                              <label className="text-[10px] text-gray-500 mb-1 block">Color</label>
                              <div className="flex gap-2 h-7">
                                <input 
                                  type="color" 
                                  value={activeObject.fill}
                                  onChange={(e) => updateObjectProperty('fill', e.target.value)}
                                  className="h-full w-full bg-transparent cursor-pointer rounded overflow-hidden border border-gray-700"
                                />
                              </div>
                          </div>
                          <div className="flex-1">
                              <label className="text-[10px] text-gray-500 mb-1 block">Stroke Color</label>
                              <div className="flex gap-2 h-7">
                                <input 
                                  type="color" 
                                  value={activeObject.stroke || '#000000'}
                                  onChange={(e) => updateObjectProperty('stroke', e.target.value)}
                                  className="h-full w-full bg-transparent cursor-pointer rounded overflow-hidden border border-gray-700"
                                />
                              </div>
                          </div>
                      </div>

                      {/* Stroke Width */}
                      <div>
                         <label className="text-[10px] text-gray-500 mb-1 block">Stroke Width</label>
                         <input 
                           type="range" min="0" max="10" step="0.5" 
                           defaultValue={activeObject.strokeWidth || 0}
                           onChange={(e) => updateObjectProperty('strokeWidth', parseFloat(e.target.value))}
                           className="w-full h-2 rounded-lg appearance-none bg-gray-700 accent-red-600"
                         />
                      </div>

                      {/* Alignment & Style */}
                      <div className="grid grid-cols-2 gap-2">
                         <div className="flex bg-gray-900 rounded-lg p-1 border border-gray-700 justify-between">
                            <button 
                              onClick={() => updateObjectProperty('textAlign', 'left')} 
                              className={`p-1 rounded hover:bg-gray-700 ${activeObject.textAlign === 'left' ? 'text-white bg-gray-700' : 'text-gray-500'}`}
                            ><AlignLeft className="w-4 h-4"/></button>
                            <button 
                              onClick={() => updateObjectProperty('textAlign', 'center')} 
                              className={`p-1 rounded hover:bg-gray-700 ${activeObject.textAlign === 'center' ? 'text-white bg-gray-700' : 'text-gray-500'}`}
                            ><AlignCenter className="w-4 h-4"/></button>
                            <button 
                              onClick={() => updateObjectProperty('textAlign', 'right')} 
                              className={`p-1 rounded hover:bg-gray-700 ${activeObject.textAlign === 'right' ? 'text-white bg-gray-700' : 'text-gray-500'}`}
                            ><AlignRight className="w-4 h-4"/></button>
                         </div>
                         <div className="flex bg-gray-900 rounded-lg p-1 border border-gray-700 justify-between">
                            <button 
                              onClick={() => updateObjectProperty('fontWeight', activeObject.fontWeight === 'bold' ? 'normal' : 'bold')} 
                              className={`p-1 rounded hover:bg-gray-700 flex-1 flex justify-center ${activeObject.fontWeight === 'bold' ? 'text-white bg-gray-700' : 'text-gray-500'}`}
                            ><Bold className="w-4 h-4"/></button>
                            <div className="w-px bg-gray-700 my-1"></div>
                            <button 
                              onClick={() => updateObjectProperty('fontStyle', activeObject.fontStyle === 'italic' ? 'normal' : 'italic')} 
                              className={`p-1 rounded hover:bg-gray-700 flex-1 flex justify-center ${activeObject.fontStyle === 'italic' ? 'text-white bg-gray-700' : 'text-gray-500'}`}
                            ><Italic className="w-4 h-4"/></button>
                         </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                       <label className="text-[10px] text-gray-500 mb-1 block">Opacity</label>
                        <input 
                          type="range" min="0.1" max="1" step="0.1" 
                          defaultValue={activeObject.opacity}
                          onChange={(e) => updateObjectProperty('opacity', parseFloat(e.target.value))}
                          className="w-full h-2 rounded-lg appearance-none bg-gray-700 accent-red-600"
                        />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: VIDEO (VEO) */}
          {activeTab === 'video' && (
            <div className="space-y-6 animate-in slide-in-from-left-5 fade-in h-full flex flex-col">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Veo Video Studio</h3>
              <p className="text-xs text-gray-500">Generate a video based on your current canvas.</p>
              
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Motion prompt (e.g. 'A cinematic pan of the scene')..."
                className="w-full h-20 bg-gray-950 border border-gray-700 rounded-lg p-3 text-sm text-gray-200 resize-none"
              />

              <div className="space-y-2">
                 <label className="text-xs text-gray-500">Video Format</label>
                 <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm">
                    <option value="16:9">16:9 Landscape</option>
                    <option value="9:16">9:16 Portrait</option>
                 </select>
              </div>

              <Button onClick={handleVeoGeneration} disabled={veoStatus === 'generating' || !prompt} className="w-full bg-green-600 hover:bg-green-700">
                {veoStatus === 'generating' ? <Loader2 className="w-4 h-4 animate-spin"/> : <><Film className="w-4 h-4 mr-2"/> Generate Video</>}
              </Button>

              {veoStatus === 'error' && <p className="text-xs text-red-400">Generation failed. Ensure you have a paid API key selected.</p>}

              {veoUrl && (
                <div className="flex-1 min-h-[200px] bg-black rounded-lg overflow-hidden border border-gray-700 flex items-center justify-center">
                  <video src={veoUrl} controls className="w-full h-full" />
                </div>
              )}
            </div>
          )}

          {/* TAB: CHAT (ANALYZE) */}
          {activeTab === 'chat' && (
             <div className="flex flex-col h-full animate-in slide-in-from-left-5 fade-in">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Canvas Analyst</h3>
                
                {/* Thinking Mode Toggle */}
                <div className="flex items-center gap-2 mb-4 p-2 bg-gray-950 rounded-lg border border-gray-800">
                   <BrainCircuit className={`w-5 h-5 ${thinkingMode ? 'text-purple-400' : 'text-gray-600'}`} />
                   <div className="flex-1">
                     <p className="text-xs font-bold text-gray-300">Deep Thinking</p>
                     <p className="text-[10px] text-gray-500">For complex logic (Gemini 3 Pro)</p>
                   </div>
                   <div 
                     className={`w-10 h-5 rounded-full p-1 cursor-pointer transition-colors ${thinkingMode ? 'bg-purple-600' : 'bg-gray-700'}`}
                     onClick={() => setThinkingMode(!thinkingMode)}
                   >
                     <div className={`w-3 h-3 bg-white rounded-full transition-transform ${thinkingMode ? 'translate-x-5' : 'translate-x-0'}`}></div>
                   </div>
                </div>

                <div className="flex-1 bg-gray-950 rounded-lg border border-gray-800 p-3 mb-3 overflow-y-auto space-y-3">
                   {chatHistory.length === 0 && <p className="text-xs text-gray-600 text-center mt-10">Ask me to analyze your design...</p>}
                   {chatHistory.map((msg, i) => (
                     <div key={i} className={`p-2 rounded-lg text-xs ${msg.role === 'user' ? 'bg-gray-800 ml-4' : 'bg-indigo-900/30 mr-4'}`}>
                       {msg.text}
                     </div>
                   ))}
                   {isThinking && <Loader2 className="w-4 h-4 animate-spin text-gray-500 mx-auto"/>}
                </div>

                <div className="flex gap-2">
                   <input 
                     value={chatInput}
                     onChange={(e) => setChatInput(e.target.value)}
                     onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeChat()}
                     placeholder="Ask about your design..."
                     className="flex-1 bg-gray-950 border border-gray-700 rounded-md px-3 text-xs focus:ring-1 focus:ring-red-500 outline-none"
                   />
                   <Button onClick={handleAnalyzeChat} disabled={isThinking || !chatInput} className="w-10 p-0">
                     <Sparkles className="w-4 h-4"/>
                   </Button>
                </div>
             </div>
          )}
        </div>

        {/* Canvas Area */}
        <div ref={containerRef} className="flex-1 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] bg-gray-950 flex items-center justify-center overflow-hidden relative">
           <div className="relative shadow-2xl shadow-black">
             <canvas ref={canvasRef} />
           </div>
           
           {/* Zoom Controls Overlay */}
           <div className="absolute bottom-4 right-20 flex gap-2">
              <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-700 rounded-lg p-2 flex items-center gap-4 text-xs text-gray-300">
                <span className="flex items-center gap-1">
                   <ZoomIn className="w-3 h-3"/> Scroll to Zoom
                </span>
                <span className="w-px h-3 bg-gray-600"></span>
                <span className="flex items-center gap-1">
                   <Move className="w-3 h-3"/> Alt + Drag
                </span>
                <button onClick={fitView} className="ml-2 hover:text-white bg-gray-700 px-2 py-1 rounded">
                   Reset View
                </button>
              </div>
           </div>

           {/* Live Assistant FAB */}
           <LiveAssistant active={liveActive} onToggle={() => setLiveActive(!liveActive)} />
        </div>
      </div>
    </div>
  );
};

// --- Main App Controller ---

function App() {
  const [currentView, setCurrentView] = useState('dashboard'); // dashboard | editor
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  const handleOpenProject = (project: Project) => {
    setActiveProject(project);
    setCurrentView('editor');
  };

  const handleNewProject = () => {
    const newProject: Project = {
      id: crypto.randomUUID(),
      title: 'New Thumbnail',
      updatedAt: new Date().toISOString()
    };
    setActiveProject(newProject);
    setCurrentView('editor');
  };

  const handleSaveProject = (project: Project) => {
    ProjectService.save(project);
    setActiveProject(project); // Update current state
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-200 font-sans selection:bg-red-500/30">
      {currentView === 'dashboard' && (
        <>
          <Navbar onNavigate={setCurrentView} currentView={currentView} />
          <Dashboard onOpenProject={handleOpenProject} onNewProject={handleNewProject} />
        </>
      )}
      
      {currentView === 'editor' && activeProject && (
        <Editor 
          project={activeProject} 
          onSave={handleSaveProject} 
          onClose={() => setCurrentView('dashboard')} 
        />
      )}
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
