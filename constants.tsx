
import React from 'react';
import { 
  Home, Baby, Gift, Coffee, Wallet, Heart, 
  TrendingUp, ShoppingBag, Utensils, Car, 
  Zap, Star, Sparkles, HandHeart, Hammer,
  Tv, Settings, Shirt, FerrisWheel, Pill,
  GraduationCap, Users, Pizza, Bus, Lightbulb,
  Gamepad2, Flower2, Dumbbell, Dog, BookOpen,
  Banknote, Coins, Briefcase, Camera, Music,
  Plane, School, TreePine, Wine, Umbrella,
  Trophy, Rocket, Palette, Languages, Laptop
} from 'lucide-react';

export const DEFAULT_CATEGORIES: Record<string, string[]> = {
  '新家开销': ['硬装', '软装置物', '家具家电', '物业维修'],
  '养娃成本': ['日常用品', '衣服鞋帽', '游玩娱乐', '医疗健康', '教育培训'],
  '人情世故': ['长辈孝敬', '红包礼金', '聚会请客'],
  '日常吃穿': ['餐饮美食', '交通出行', '居家日用', '水电燃气', '休闲娱乐'],
  '生活品质': ['鲜花绿植', '健身运动', '宠物生活', '精神食粮'],
  '收入': ['工资', '奖金', '理财', '其他']
};

export const MEMBERS = ['公共账户', 'HW', 'QQ'];

export const ALL_AVAILABLE_ICONS: Record<string, React.ReactNode> = {
  Home: <Home />, Baby: <Baby />, Gift: <Gift />, Coffee: <Coffee />, Wallet: <Wallet />,
  Heart: <Heart />, TrendingUp: <TrendingUp />, ShoppingBag: <ShoppingBag />, Utensils: <Utensils />,
  Car: <Car />, Zap: <Zap />, Star: <Star />, Sparkles: <Sparkles />, HandHeart: <HandHeart />,
  Hammer: <Hammer />, Tv: <Tv />, Settings: <Settings />, Shirt: <Shirt />, FerrisWheel: <FerrisWheel />,
  Pill: <Pill />, GraduationCap: <GraduationCap />, Users: <Users />, Pizza: <Pizza />, Bus: <Bus />,
  Lightbulb: <Lightbulb />, Gamepad2: <Gamepad2 />, Flower2: <Flower2 />, Dumbbell: <Dumbbell />,
  Dog: <Dog />, BookOpen: <BookOpen />, Banknote: <Banknote />, Coins: <Coins />, Briefcase: <Briefcase />,
  Camera: <Camera />, Music: <Music />, Plane: <Plane />, School: <School />, TreePine: <TreePine />,
  Wine: <Wine />, Umbrella: <Umbrella />, Trophy: <Trophy />, Rocket: <Rocket />, Palette: <Palette />,
  Languages: <Languages />, Laptop: <Laptop />
};

export const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  '新家开销': <Home className="w-5 h-5" />,
  '养娃成本': <Baby className="w-5 h-5" />,
  '人情世故': <HandHeart className="w-5 h-5" />,
  '日常吃穿': <Utensils className="w-5 h-5" />,
  '生活品质': <Sparkles className="w-5 h-5" />,
  '收入': <TrendingUp className="w-5 h-5" />,
  '其他': <Wallet className="w-5 h-5" />
};

export const SUB_CATEGORY_ICONS: Record<string, React.ReactNode> = {
  '硬装': <Hammer className="w-5 h-5" />,
  '软装置物': <ShoppingBag className="w-5 h-5" />,
  '家具家电': <Tv className="w-5 h-5" />,
  '物业维修': <Settings className="w-5 h-5" />,
  '日常用品': <ShoppingBag className="w-5 h-5" />,
  '衣服鞋帽': <Shirt className="w-5 h-5" />,
  '游玩娱乐': <FerrisWheel className="w-5 h-5" />,
  '医疗健康': <Pill className="w-5 h-5" />,
  '教育培训': <GraduationCap className="w-5 h-5" />,
  '长辈孝敬': <Heart className="w-5 h-5" />,
  '红包礼金': <Gift className="w-5 h-5" />,
  '聚会请客': <Users className="w-5 h-5" />,
  '餐饮美食': <Pizza className="w-5 h-5" />,
  '交通出行': <Bus className="w-5 h-5" />,
  '居家日用': <Coffee className="w-5 h-5" />,
  '水电燃气': <Lightbulb className="w-5 h-5" />,
  '休闲娱乐': <Gamepad2 className="w-5 h-5" />,
  '鲜花绿植': <Flower2 className="w-5 h-5" />,
  '健身运动': <Dumbbell className="w-5 h-5" />,
  '宠物生活': <Dog className="w-5 h-5" />,
  '精神食粮': <BookOpen className="w-5 h-5" />,
  '工资': <Briefcase className="w-5 h-5" />,
  '奖金': <Banknote className="w-5 h-5" />,
  '理财': <Coins className="w-5 h-5" />,
  '其他': <Wallet className="w-5 h-5" />
};

export const CATEGORY_COLORS: Record<string, string> = {
  '新家开销': 'bg-indigo-500',
  '养娃成本': 'bg-amber-400',
  '人情世故': 'bg-rose-400',
  '日常吃穿': 'bg-emerald-400',
  '生活品质': 'bg-violet-400',
  '收入': 'bg-green-500',
  '其他': 'bg-slate-400'
};

export const MEMBER_AVATARS: Record<string, string> = {
  '公共账户': 'bg-slate-100 text-slate-500',
  'HW': 'bg-blue-100 text-blue-600',
  'QQ': 'bg-pink-100 text-pink-600'
};
