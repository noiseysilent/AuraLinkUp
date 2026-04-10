import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Youtube, Instagram, Twitter, Facebook, Music2, Link2, Share2, User, ArrowRight, Sparkles, Palette, Check, Loader2, Gamepad2, CheckCircle2, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import MouseTrail from './components/MouseTrail';
import GoldDust from './components/GoldDust';
import LoadingScreen from './components/LoadingScreen';
import { UserProfile, SocialLinks, ThemeType } from './types';
import { nanoid } from 'nanoid';
import { cn } from '@/lib/utils';
import { db, auth } from '@/lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser 
} from 'firebase/auth';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || 'anonymous',
      email: auth.currentUser?.email,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

type View = 'auth' | 'creator' | 'profile' | 'gate';

const THEMES: { id: ThemeType; name: string; preview: string; color: string; dustColor?: string }[] = [
  { id: 'gold', name: 'Golden Aura', preview: 'bg-black border-gold', color: '#FFD700', dustColor: 'rgba(255, 215, 0, opacity)' },
  { id: 'neon', name: 'Cyber Neon', preview: 'bg-[#050505] border-[#00f3ff]', color: '#00f3ff', dustColor: 'rgba(0, 243, 255, opacity)' },
  { id: 'dark', name: 'Midnight', preview: 'bg-zinc-950 border-white', color: '#ffffff', dustColor: 'rgba(255, 255, 255, opacity)' },
  { id: 'minimal', name: 'Pure Minimal', preview: 'bg-white border-black', color: '#000000' },
];

export default function App() {
  const [view, setView] = useState<View>('auth');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<ThemeType>('gold');
  const [links, setLinks] = useState<SocialLinks>({
    youtube: '',
    instagram: '',
    tiktok: '',
    twitter: '',
    facebook: '',
    roblox: '',
    efootball: ''
  });
  const [generatedId, setGeneratedId] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [enabledPlatforms, setEnabledPlatforms] = useState<string[]>(['youtube', 'instagram', 'tiktok', 'twitter', 'facebook', 'roblox', 'efootball']);
  const [clickedLinks, setClickedLinks] = useState<string[]>([]);

  const PLATFORMS = [
    { id: 'youtube', name: 'YouTube', icon: Youtube },
    { id: 'instagram', name: 'Instagram', icon: Instagram },
    { id: 'tiktok', name: 'TikTok', icon: Music2 },
    { id: 'twitter', name: 'X (Twitter)', icon: Twitter },
    { id: 'facebook', name: 'Facebook', icon: Facebook },
    { id: 'roblox', name: 'Roblox', icon: Gamepad2 },
    { id: 'efootball', name: 'eFootball', icon: Trophy },
  ];

  const togglePlatform = (id: string) => {
    setEnabledPlatforms(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            setUsername(userDoc.data().username);
            setView('creator');
          } else {
            // User exists in Auth but not in Firestore yet (common during signup)
            // We'll stay in creator view if we have a username from the signup form
            if (username) {
              setView('creator');
            }
          }
        } catch (error) {
          // Only log if it's not a "not found" error
          console.error("Error fetching user doc:", error);
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setView('auth');
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Check for ID in URL
  useEffect(() => {
    const fetchProfile = async () => {
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id');
      if (id) {
        setLoading(true);
        try {
          const docRef = doc(db, 'profiles', id);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            setProfileData(docSnap.data() as UserProfile);
            setView('gate');
          } else {
            toast.error('Profile not found');
            if (!user) setView('auth');
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `profiles/${id}`);
        } finally {
          setLoading(false);
        }
      }
    };
    
    fetchProfile();
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignUp) {
        if (!username.trim()) throw new Error('Username is required');
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Create user document
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          uid: userCredential.user.uid,
          email,
          username,
          createdAt: Date.now()
        });
        toast.success('Account created!');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success('Logged in!');
      }
      setView('creator');
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setView('auth');
    toast.success('Logged out');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const id = nanoid(10);
    
    const newProfile: UserProfile = {
      id,
      username,
      links,
      theme: selectedTheme,
      createdAt: Date.now(),
      ownerId: user?.uid
    };

    try {
      await setDoc(doc(db, 'profiles', id), newProfile);
      setGeneratedId(id);
      toast.success('Link generated successfully!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `profiles/${id}`);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    const url = `https://auralinkup.user/${username}.${generatedId}.com`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  if (loading) {
    return <LoadingScreen />;
  }

  const renderAuth = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-md mx-auto px-4"
    >
      <Card className="glass-gold border-gold/20 shadow-2xl shadow-gold/10">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 bg-gold/10 rounded-full flex items-center justify-center mb-4 border border-gold/30">
            <Sparkles className="text-gold w-8 h-8" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tighter text-gold">AuraLink</CardTitle>
          <CardDescription className="text-zinc-400">
            {isSignUp ? 'Create your golden identity' : 'Step back into your digital presence'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAuth} className="space-y-4">
            {isSignUp && (
              <div className="space-y-2">
                <Label htmlFor="username" className="text-gold/80">Username</Label>
                <Input
                  id="username"
                  placeholder="user......"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-white/5 border-white/10 focus:border-gold/50 h-12"
                  required
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gold/80">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="aura@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white/5 border-white/10 focus:border-gold/50 h-12"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gold/80">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-white/5 border-white/10 focus:border-gold/50 h-12"
                required
              />
            </div>
            <Button type="submit" className="w-full h-12 bg-gold hover:bg-gold/80 text-black font-bold text-lg rounded-xl transition-all">
              {isSignUp ? 'Sign Up' : 'Login'} <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="w-full text-center text-sm text-zinc-500 hover:text-gold transition-colors"
            >
              {isSignUp ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
            </button>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );

  const renderCreator = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="w-full max-w-5xl mx-auto px-4 py-12"
    >
      <div className="flex justify-between items-center mb-12">
        <div className="text-left">
          <h2 className="text-4xl font-bold text-gold mb-2">Create Your Aura</h2>
          <p className="text-zinc-400">Welcome back, @{username}</p>
        </div>
        <Button variant="outline" onClick={handleLogout} className="border-white/10 text-zinc-400 hover:text-white">
          Logout
        </Button>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        <Card className="glass border-white/10 lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Palette className="text-gold w-5 h-5" /> Choose Theme
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedTheme(t.id)}
                className={cn(
                  "relative group flex flex-col items-center gap-2 p-3 rounded-xl border transition-all duration-300",
                  selectedTheme === t.id ? "border-gold bg-gold/10" : "border-white/10 hover:border-white/30 bg-white/5"
                )}
              >
                <div className={cn("w-full h-12 rounded-lg border-2", t.preview)} />
                <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-400 group-hover:text-gold transition-colors">
                  {t.name}
                </span>
                {selectedTheme === t.id && (
                  <div className="absolute top-1 right-1 bg-gold text-black rounded-full p-0.5">
                    <Check className="w-3 h-3" />
                  </div>
                )}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="glass border-white/10 lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Share2 className="text-gold w-5 h-5" /> Platforms
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                onClick={() => togglePlatform(p.id)}
                className={cn(
                  "w-full flex items-center justify-between p-3 rounded-xl border transition-all",
                  enabledPlatforms.includes(p.id) ? "border-gold/50 bg-gold/5 text-gold" : "border-white/5 bg-white/5 text-zinc-500"
                )}
              >
                <div className="flex items-center gap-3">
                  <p.icon className="w-5 h-5" />
                  <span className="font-medium">{p.name}</span>
                </div>
                {enabledPlatforms.includes(p.id) && <Check className="w-4 h-4" />}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="glass border-white/10 lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Link2 className="text-gold w-5 h-5" /> Social Links
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {enabledPlatforms.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-zinc-500 text-sm italic">Select platforms to add links</p>
              </div>
            ) : (
              PLATFORMS.filter(p => enabledPlatforms.includes(p.id)).map(p => (
                <div key={p.id} className="space-y-2">
                  <Label className="flex items-center gap-2 text-zinc-400">
                    <p.icon className="w-4 h-4" /> {p.name}
                  </Label>
                  <Input
                    placeholder={`Enter ${p.name} Username`}
                    value={links[p.id as keyof SocialLinks]}
                    onChange={(e) => setLinks({ ...links, [p.id]: e.target.value })}
                    className="bg-white/5 border-white/10 focus:border-gold/50"
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-1">
          <Card className="glass-gold border-gold/20 h-full flex flex-col justify-center items-center p-8 text-center">
            {!generatedId ? (
              <>
                <div className="w-20 h-20 bg-gold/10 rounded-full flex items-center justify-center mb-6 animate-pulse">
                  <Share2 className="text-gold w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold text-gold mb-4">Ready to Share?</h3>
                <Button onClick={handleGenerate} className="w-full bg-gold text-black font-bold py-6 rounded-2xl text-lg">
                  Generate Aura Link
                </Button>
              </>
            ) : (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full">
                <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Sparkles className="text-green-400 w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Your link is live!</h3>
                <p className="text-zinc-400 mb-6 text-sm">Share this with your audience</p>
                <div className="bg-black/40 p-4 rounded-xl border border-white/10 mb-6 break-all font-mono text-xs text-gold">
                  https://auralinkup.user/{username}.{generatedId}.com
                </div>
                <div className="flex gap-2">
                  <Button onClick={copyToClipboard} variant="outline" className="flex-1 border-gold/30 text-gold hover:bg-gold/10">
                    Copy Link
                  </Button>
                  <Button onClick={() => window.open(`/?id=${generatedId}`, '_blank')} className="flex-1 bg-gold text-black">
                    View Profile
                  </Button>
                </div>
              </motion.div>
            )}
          </Card>
        </div>
      </div>
    </motion.div>
  );

  const renderGate = () => {
    if (!profileData) return null;

    const gateLinks = [
      { id: 'ig1', name: 'noise_ysilent', url: 'https://instagram.com/noise_ysilent', icon: Instagram, color: 'text-pink-500', required: false, label: 'Follow (Optional)' },
      { id: 'yt1', name: '6Crz...', url: 'https://youtube.com/@6crz.103', icon: Youtube, color: 'text-red-500', required: true, label: 'Subscribe (Required)' },
      { id: 'yt2', name: 'E. gaming.', url: 'https://youtube.com/@salome-yw8il', icon: Youtube, color: 'text-red-500', required: true, label: 'Subscribe (Required)' },
    ];

    const requiredLinks = gateLinks.filter(link => link.required);
    const allRequiredClicked = requiredLinks.every(link => clickedLinks.includes(link.id));

    const handleGateClick = (id: string, url: string) => {
      if (!clickedLinks.includes(id)) {
        setClickedLinks(prev => [...prev, id]);
      }
      window.open(url, '_blank');
    };

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.1 }}
        className="w-full max-w-md mx-auto px-4 text-center"
      >
        <Card className="glass-gold border-gold/20 shadow-2xl shadow-gold/10 overflow-hidden">
          <CardHeader className="space-y-4">
            <div className="mx-auto w-20 h-20 bg-gold/10 rounded-full flex items-center justify-center border border-gold/30 animate-pulse">
              <Sparkles className="text-gold w-10 h-10" />
            </div>
            <CardTitle className="text-3xl font-black text-gold tracking-tighter uppercase">Support to Continue</CardTitle>
            <CardDescription className="text-zinc-400">Subscribe to the YouTube channels to unlock the profile.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              {gateLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => handleGateClick(link.id, link.url)}
                  className={cn(
                    "flex items-center justify-between p-4 rounded-xl border transition-all group w-full text-left relative overflow-hidden",
                    clickedLinks.includes(link.id) 
                      ? "bg-green-500/10 border-green-500/50" 
                      : "bg-white/5 border-white/10 hover:border-gold/50 hover:bg-gold/5"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <link.icon className={cn("w-5 h-5", link.color)} />
                    <div className="flex flex-col">
                      <span className="font-bold text-white leading-tight">{link.name}</span>
                      <span className={cn(
                        "text-[10px] uppercase tracking-wider font-bold",
                        link.required ? "text-gold/50" : "text-zinc-500"
                      )}>{link.label}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {clickedLinks.includes(link.id) ? (
                      <CheckCircle2 className="w-5 h-5 text-green-400 animate-in zoom-in duration-300" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-gold group-hover:translate-x-1 transition-all" />
                    )}
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-4">
              <Button 
                onClick={() => allRequiredClicked && setView('profile')}
                disabled={!allRequiredClicked}
                className={cn(
                  "w-full h-14 font-black text-lg rounded-xl transition-all duration-500",
                  allRequiredClicked 
                    ? "bg-gold hover:bg-gold/80 text-black shadow-[0_0_20px_rgba(255,215,0,0.3)]" 
                    : "bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50"
                )}
              >
                {allRequiredClicked ? "CONTINUE TO PROFILE" : "SUBSCRIBE TO UNLOCK"}
              </Button>
              {!allRequiredClicked && (
                <p className="text-[10px] text-zinc-500 mt-3 uppercase tracking-widest font-bold animate-pulse">
                  Subscribe to both YouTube channels to unlock
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  const renderProfile = () => {
    if (!profileData) return null;

    const theme = THEMES.find(t => t.id === profileData.theme) || THEMES[0];
    const isMinimal = profileData.theme === 'minimal';
    const isNeon = profileData.theme === 'neon';
    const isDark = profileData.theme === 'dark';

    const getPlatformUrl = (platform: string, value: string) => {
      if (!value) return '';
      if (value.startsWith('http')) return value;
      
      switch (platform) {
        case 'youtube': return `https://youtube.com/@${value}`;
        case 'instagram': return `https://instagram.com/${value}`;
        case 'tiktok': return `https://tiktok.com/@${value}`;
        case 'twitter': return `https://x.com/${value}`;
        default: return value;
      }
    };

    const socialPlatforms = [
      { name: 'YouTube', icon: Youtube, url: getPlatformUrl('youtube', profileData.links.youtube || ''), color: isMinimal ? 'hover:bg-zinc-100' : 'hover:bg-red-600/20 hover:border-red-600/50' },
      { name: 'Instagram', icon: Instagram, url: getPlatformUrl('instagram', profileData.links.instagram || ''), color: isMinimal ? 'hover:bg-zinc-100' : 'hover:bg-pink-600/20 hover:border-pink-600/50' },
      { name: 'TikTok', icon: Music2, url: getPlatformUrl('tiktok', profileData.links.tiktok || ''), color: isMinimal ? 'hover:bg-zinc-100' : 'hover:bg-zinc-100/20 hover:border-zinc-100/50' },
      { name: 'X (Twitter)', icon: Twitter, url: getPlatformUrl('twitter', profileData.links.twitter || ''), color: isMinimal ? 'hover:bg-zinc-100' : 'hover:bg-blue-400/20 hover:border-blue-400/50' },
      { name: 'Facebook', icon: Facebook, url: getPlatformUrl('facebook', profileData.links.facebook || ''), color: isMinimal ? 'hover:bg-zinc-100' : 'hover:bg-blue-600/20 hover:border-blue-600/50' },
      { name: 'Roblox', icon: Gamepad2, url: getPlatformUrl('roblox', profileData.links.roblox || ''), color: isMinimal ? 'hover:bg-zinc-100' : 'hover:bg-orange-600/20 hover:border-orange-600/50' },
      { name: 'eFootball', icon: Trophy, url: getPlatformUrl('efootball', profileData.links.efootball || ''), color: isMinimal ? 'hover:bg-zinc-100' : 'hover:bg-blue-500/20 hover:border-blue-500/50' },
    ].filter(p => p.url);

    return (
      <div className={cn(
        "min-h-screen w-full transition-colors duration-1000 flex flex-col items-center",
        profileData.theme === 'minimal' ? "bg-white text-black" : 
        profileData.theme === 'neon' ? "bg-[#050505] text-[#00f3ff]" :
        profileData.theme === 'dark' ? "bg-black text-white" : "bg-zinc-950 text-gold"
      )}>
        {theme.dustColor && <GoldDust color={theme.dustColor} />}
        <MouseTrail color={theme.color} />

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="w-full max-w-md mx-auto px-4 py-20 flex flex-col items-center relative z-10"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className={cn(
              "w-32 h-32 rounded-full border-4 p-1 mb-6 relative",
              isMinimal ? "border-black" : isNeon ? "border-[#00f3ff] shadow-[0_0_20px_rgba(0,243,255,0.5)]" : "border-gold"
            )}
          >
            <div className={cn(
              "w-full h-full rounded-full flex items-center justify-center",
              isMinimal ? "bg-zinc-100" : isNeon ? "bg-[#00f3ff]/10" : "bg-gradient-to-tr from-gold to-yellow-200"
            )}>
              <User className={cn("w-16 h-16", isMinimal ? "text-black" : isNeon ? "text-[#00f3ff]" : "text-black")} />
            </div>
            <div className={cn(
              "absolute -bottom-2 -right-2 p-2 rounded-full shadow-lg",
              isMinimal ? "bg-black text-white" : isNeon ? "bg-[#00f3ff] text-black" : "bg-gold text-black"
            )}>
              <Sparkles className="w-4 h-4" />
            </div>
          </motion.div>

          <motion.h1
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className={cn(
              "text-4xl font-black mb-2 tracking-tighter",
              isMinimal ? "text-black" : isNeon ? "text-[#00f3ff] drop-shadow-[0_0_10px_rgba(0,243,255,0.5)]" : "text-white"
            )}
          >
            @{profileData.username}
          </motion.h1>
          
          <motion.p
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className={cn(
              "font-medium mb-12 uppercase tracking-[0.2em] text-xs",
              isMinimal ? "text-zinc-400" : isNeon ? "text-[#00f3ff]/60" : "text-gold/60"
            )}
          >
            Digital Identity • AuraLink
          </motion.p>

          <div className="w-full space-y-4">
            {socialPlatforms.map((platform, index) => (
              <motion.a
                key={platform.name}
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                whileHover={{ 
                  scale: 1.02,
                  boxShadow: isMinimal ? "0 4px 12px rgba(0,0,0,0.05)" : "0 0 25px rgba(255, 215, 0, 0.3)",
                  borderColor: isMinimal ? "rgba(0,0,0,0.2)" : "rgba(255, 215, 0, 0.4)"
                }}
                transition={{ 
                  delay: 0.5 + index * 0.1,
                  type: "spring",
                  stiffness: 400,
                  damping: 10
                }}
                className={cn(
                  "w-full h-16 flex items-center justify-between px-6 rounded-2xl transition-all duration-300 group",
                  isMinimal ? "bg-zinc-50 border border-zinc-200" : "glass border-white/10",
                  platform.color
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "p-2 rounded-lg transition-all duration-300 group-hover:scale-110",
                    isMinimal ? "bg-white" : "bg-white/5 group-hover:bg-white/10"
                  )}>
                    <platform.icon className={cn(
                      "w-6 h-6 transition-colors",
                      isMinimal ? "text-black" : isNeon ? "text-[#00f3ff]" : "text-white group-hover:text-gold"
                    )} />
                  </div>
                  <span className={cn(
                    "text-lg font-bold transition-colors",
                    isMinimal ? "text-black" : isNeon ? "text-[#00f3ff]" : "text-white/90 group-hover:text-white"
                  )}>{platform.name}</span>
                </div>
                <ArrowRight className={cn(
                  "w-5 h-5 transition-all",
                  isMinimal ? "text-zinc-300 group-hover:text-black" : "text-white/30 group-hover:translate-x-1",
                  isNeon ? "group-hover:text-[#00f3ff]" : "group-hover:text-gold"
                )} />
              </motion.a>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="mt-20"
          >
            <Button
              variant="ghost"
              onClick={() => setView('auth')}
              className={cn(
                "transition-colors text-xs uppercase tracking-widest",
                isMinimal ? "text-zinc-400 hover:text-black" : "text-zinc-500 hover:text-gold"
              )}
            >
              Create Your Own AuraLink
            </Button>
          </motion.div>
        </motion.div>
      </div>
    );
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center">
      {(view !== 'profile' && view !== 'gate') && (
        <>
          <GoldDust />
          <MouseTrail />
          {/* Decorative background elements */}
          <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-gold/5 blur-[120px] rounded-full animate-float" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-gold/5 blur-[120px] rounded-full animate-float" style={{ animationDelay: '-5s' }} />
          </div>
        </>
      )}
      
      <AnimatePresence mode="wait">
        {view === 'auth' && renderAuth()}
        {view === 'creator' && renderCreator()}
        {view === 'gate' && renderGate()}
        {view === 'profile' && renderProfile()}
      </AnimatePresence>
    </div>
  );
}
