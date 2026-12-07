import React from 'react';
import {
  ShieldCheck, BellRing, Sparkles, CircleAlert, ArrowRight, X, Gauge, LogOut, Menu, Bell,
  Wallet, TrendingUp, Receipt, Info, ArrowUpRight, Check, SlidersHorizontal, TriangleAlert,
  ShieldAlert, FileDown, Download, ChevronLeft, ChevronRight, RotateCcw, SendHorizontal,
  MessageCircleQuestion, CloudUpload, Search, Trash2, Lock, Maximize2, CircleCheck, House,
  Calculator, ChartNoAxesColumn, CalendarDays, FolderOpen, UserRound, AlarmClock, FileCheck,
  Activity, Percent, Landmark, BellPlus, ArrowLeftRight, Plus, TrendingDown, Inbox, Pencil,
  Trophy, Scale, Users, KeyRound, FileText, BadgeCheck, Zap, Target, CircleX,
  Coins, Settings, Shield, Upload, ChevronDown, Clock, Wand2, FileSpreadsheet, Smartphone
} from 'lucide-react';

const MAP = {
  'shield-check': ShieldCheck, 'bell-ring': BellRing, sparkles: Sparkles, 'circle-alert': CircleAlert,
  'arrow-right': ArrowRight, x: X, gauge: Gauge, 'log-out': LogOut, menu: Menu, bell: Bell,
  wallet: Wallet, 'trending-up': TrendingUp, receipt: Receipt, info: Info, 'arrow-up-right': ArrowUpRight,
  check: Check, 'sliders-horizontal': SlidersHorizontal, 'triangle-alert': TriangleAlert,
  'shield-alert': ShieldAlert, 'file-down': FileDown, download: Download, 'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight, 'rotate-ccw': RotateCcw, 'send-horizontal': SendHorizontal,
  'message-circle-question': MessageCircleQuestion, 'upload-cloud': CloudUpload, search: Search,
  'trash-2': Trash2, lock: Lock, 'maximize-2': Maximize2, 'circle-check': CircleCheck, house: House,
  calculator: Calculator, 'chart-no-axes-column': ChartNoAxesColumn, 'calendar-days': CalendarDays,
  'folder-open': FolderOpen, 'user-round': UserRound, 'alarm-clock': AlarmClock, 'file-check': FileCheck,
  activity: Activity, percent: Percent, landmark: Landmark, 'bell-plus': BellPlus,
  'arrow-left-right': ArrowLeftRight, plus: Plus, 'trending-down': TrendingDown, inbox: Inbox, pencil: Pencil,
  trophy: Trophy, scale: Scale, users: Users, 'key-round': KeyRound, 'file-text': FileText, 'badge-check': BadgeCheck,
  zap: Zap, target: Target, 'circle-x': CircleX,
  coins: Coins, settings: Settings, shield: Shield, upload: Upload, 'chevron-down': ChevronDown, clock: Clock, wand: Wand2,
  'file-sheet': FileSpreadsheet, smartphone: Smartphone
};

export default function Icon({ name, size = 18, stroke = 1.75, style }) {
  const C = MAP[name];
  if (!C) return null;
  return (
    <span style={{ display: 'inline-flex', flex: 'none', ...style }}>
      <C size={size} strokeWidth={stroke} />
    </span>
  );
}
