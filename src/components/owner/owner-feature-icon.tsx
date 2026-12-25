"use client";

import * as React from "react";
import {
  BadgeIndianRupee,
  BellRing,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Calculator,
  CalendarCheck,
  CalendarClock,
  CalendarSync,
  ChartNoAxesCombined,
  ClipboardCheck,
  FilePenLine,
  FileSignature,
  FileSpreadsheet,
  FolderLock,
  FolderOpen,
  GitCompareArrows,
  Globe,
  HardHat,
  History,
  ImagePlus,
  Inbox,
  KeyRound,
  Landmark,
  Layers,
  LineChart,
  MapPinned,
  MessageCircle,
  MessageSquareText,
  Orbit,
  PenTool,
  PhoneCall,
  Receipt,
  Repeat,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Vault,
  Wallet,
  Wrench,
} from "lucide-react";
import type { OwnerFutureFeatureIconName } from "@/lib/owner/owner-feature-registry";

export function OwnerFeatureIcon({
  name,
  className,
}: {
  name: OwnerFutureFeatureIconName;
  className?: string;
}) {
  switch (name) {
    case "Sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    case "KeyRound":
      return <KeyRound className={className} aria-hidden="true" />;
    case "Building2":
      return <Building2 className={className} aria-hidden="true" />;
    case "FolderOpen":
      return <FolderOpen className={className} aria-hidden="true" />;
    case "Bot":
      return <Bot className={className} aria-hidden="true" />;
    case "ChartNoAxesCombined":
      return <ChartNoAxesCombined className={className} aria-hidden="true" />;
    case "Scale":
      return <Scale className={className} aria-hidden="true" />;
    case "FilePenLine":
      return <FilePenLine className={className} aria-hidden="true" />;
    case "ImagePlus":
      return <ImagePlus className={className} aria-hidden="true" />;
    case "BadgeIndianRupee":
      return <BadgeIndianRupee className={className} aria-hidden="true" />;
    case "MapPinned":
      return <MapPinned className={className} aria-hidden="true" />;
    case "GitCompareArrows":
      return <GitCompareArrows className={className} aria-hidden="true" />;
    case "Users":
      return <Users className={className} aria-hidden="true" />;
    case "Wallet":
      return <Wallet className={className} aria-hidden="true" />;
    case "TrendingUp":
      return <TrendingUp className={className} aria-hidden="true" />;
    case "BellRing":
      return <BellRing className={className} aria-hidden="true" />;
    case "FileSignature":
      return <FileSignature className={className} aria-hidden="true" />;
    case "ShieldCheck":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "Vault":
      return <Vault className={className} aria-hidden="true" />;
    case "Wrench":
      return <Wrench className={className} aria-hidden="true" />;
    case "Receipt":
      return <Receipt className={className} aria-hidden="true" />;
    case "CalendarClock":
      return <CalendarClock className={className} aria-hidden="true" />;
    case "ClipboardCheck":
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case "HardHat":
      return <HardHat className={className} aria-hidden="true" />;
    case "History":
      return <History className={className} aria-hidden="true" />;
    case "FolderLock":
      return <FolderLock className={className} aria-hidden="true" />;
    case "PenTool":
      return <PenTool className={className} aria-hidden="true" />;
    case "BookOpen":
      return <BookOpen className={className} aria-hidden="true" />;
    case "Orbit":
      return <Orbit className={className} aria-hidden="true" />;
    case "Globe":
      return <Globe className={className} aria-hidden="true" />;
    case "Share2":
      return <Share2 className={className} aria-hidden="true" />;
    case "MessageSquareText":
      return <MessageSquareText className={className} aria-hidden="true" />;
    case "PhoneCall":
      return <PhoneCall className={className} aria-hidden="true" />;
    case "MessageCircle":
      return <MessageCircle className={className} aria-hidden="true" />;
    case "Inbox":
      return <Inbox className={className} aria-hidden="true" />;
    case "Repeat":
      return <Repeat className={className} aria-hidden="true" />;
    case "CalendarCheck":
      return <CalendarCheck className={className} aria-hidden="true" />;
    case "CalendarSync":
      return <CalendarSync className={className} aria-hidden="true" />;
    case "Briefcase":
      return <Briefcase className={className} aria-hidden="true" />;
    case "LineChart":
      return <LineChart className={className} aria-hidden="true" />;
    case "Calculator":
      return <Calculator className={className} aria-hidden="true" />;
    case "Landmark":
      return <Landmark className={className} aria-hidden="true" />;
    case "FileSpreadsheet":
      return <FileSpreadsheet className={className} aria-hidden="true" />;
    case "Layers":
      return <Layers className={className} aria-hidden="true" />;
  }
}
