/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Mic, 
  MicOff, 
  CheckCircle2, 
  Circle, 
  Edit2, 
  X, 
  Save,
  ListTodo
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Task } from './types';

// Speech Recognition Types
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: any) => void;
  onend: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('voice-tasks');
    return saved ? JSON.parse(saved) : [];
  });
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    localStorage.setItem('voice-tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          addTask(transcript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const addTask = (text: string) => {
    if (!text.trim()) return;
    const newTask: Task = {
      id: crypto.randomUUID(),
      text: text.trim(),
      completed: false,
      createdAt: Date.now(),
    };
    setTasks(prev => [newTask, ...prev]);
    setInputValue('');
  };

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(task => 
      task.id === id ? { ...task, completed: !task.completed } : task
    ));
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  const startEditing = (task: Task) => {
    setEditingId(task.id);
    setEditValue(task.text);
  };

  const saveEdit = () => {
    if (editingId && editValue.trim()) {
      setTasks(prev => prev.map(task => 
        task.id === editingId ? { ...task, text: editValue.trim() } : task
      ));
      setEditingId(null);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (error) {
        console.error('Failed to start recognition:', error);
      }
    }
  };

  const completedCount = tasks.filter(t => t.completed).length;

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4 font-sans">
      <Card className="w-full max-w-md shadow-xl border-neutral-200/60 overflow-hidden">
        <CardHeader className="bg-white border-b border-neutral-100 pb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <ListTodo className="w-5 h-5 text-primary" />
              </div>
              <CardTitle className="text-2xl font-bold tracking-tight">Voice Tasks</CardTitle>
            </div>
            <Badge variant="secondary" className="px-2.5 py-0.5 rounded-full font-medium">
              {completedCount}/{tasks.length} Done
            </Badge>
          </div>
          <CardDescription className="text-neutral-500">
            Add tasks manually or use your voice
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                placeholder="What needs to be done?"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTask(inputValue)}
                className="pr-10 h-11 border-neutral-200 focus-visible:ring-primary/20"
              />
              <Button
                size="icon"
                variant="ghost"
                className={cn(
                  "absolute right-1 top-1 h-9 w-9 rounded-md transition-all",
                  isListening ? "text-red-500 bg-red-50 hover:bg-red-100" : "text-neutral-400 hover:text-primary"
                )}
                onClick={toggleListening}
                title={isListening ? "Stop listening" : "Add via voice"}
              >
                {isListening ? <Mic className="w-4 h-4 animate-pulse" /> : <MicOff className="w-4 h-4" />}
              </Button>
            </div>
            <Button 
              onClick={() => addTask(inputValue)} 
              className="h-11 px-4 shadow-sm"
            >
              <Plus className="w-5 h-5" />
            </Button>
          </div>

          <ScrollArea className="h-[400px] pr-4 -mr-4">
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {tasks.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center py-12 text-neutral-400"
                  >
                    <p className="text-sm">No tasks yet. Start by adding one!</p>
                  </motion.div>
                ) : (
                  tasks.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, x: -20 }}
                      transition={{ duration: 0.2 }}
                      className={cn(
                        "group flex items-center gap-3 p-3 rounded-xl border transition-all duration-200",
                        task.completed 
                          ? "bg-neutral-50 border-neutral-100 opacity-75" 
                          : "bg-white border-neutral-200 shadow-sm hover:border-primary/30 hover:shadow-md"
                      )}
                    >
                      <Checkbox
                        checked={task.completed}
                        onCheckedChange={() => toggleTask(task.id)}
                        className="rounded-full w-5 h-5 border-neutral-300 data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
                      />
                      
                      <div className="flex-1 min-w-0">
                        {editingId === task.id ? (
                          <div className="flex items-center gap-2">
                            <Input
                              autoFocus
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                              className="h-8 text-sm py-1"
                            />
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600" onClick={saveEdit}>
                              <Save className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-neutral-400" onClick={() => setEditingId(null)}>
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className={cn(
                            "text-sm font-medium transition-all block truncate",
                            task.completed && "line-through text-neutral-400"
                          )}>
                            {task.text}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!task.completed && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-neutral-400 hover:text-primary"
                            onClick={() => startEditing(task)}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-neutral-400 hover:text-red-500"
                          onClick={() => deleteTask(task.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </ScrollArea>
        </CardContent>

        <div className="p-4 bg-neutral-50 border-t border-neutral-100 text-[10px] text-neutral-400 flex justify-between items-center">
          <span>{tasks.length} tasks total</span>
          <div className="flex gap-2">
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500" /> Completed
            </span>
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-primary" /> Active
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
