"use client";

import * as React from "react";
import {
  ArrowLeftRight,
  Bot,
  CalendarClock,
  CalendarDays,
  ChartNoAxesCombined,
  ContactRound,
  CopyCheck,
  FileText,
  Gauge,
  Handshake,
  History,
  ListChecks,
  MessageCircle,
  MessagesSquare,
  Network,
  PhoneCall,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Upload,
  UserRoundCheck,
  UsersRound,
  Workflow,
} from "lucide-react";
import type { BrokerFeatureIconName } from "@/lib/broker/broker-feature-registry";

export function BrokerFeatureIcon({
  name,
  className,
}: {
  name: BrokerFeatureIconName;
  className?: string;
}) {
  switch (name) {
    case "ListChecks":
      return <ListChecks className={className} aria-hidden="true" />;
    case "Target":
      return <Target className={className} aria-hidden="true" />;
    case "Gauge":
      return <Gauge className={className} aria-hidden="true" />;
    case "CopyCheck":
      return <CopyCheck className={className} aria-hidden="true" />;
    case "ShieldCheck":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "ShieldAlert":
      return <ShieldAlert className={className} aria-hidden="true" />;
    case "ArrowLeftRight":
      return <ArrowLeftRight className={className} aria-hidden="true" />;
    case "MessageCircle":
      return <MessageCircle className={className} aria-hidden="true" />;
    case "MessagesSquare":
      return <MessagesSquare className={className} aria-hidden="true" />;
    case "CalendarDays":
      return <CalendarDays className={className} aria-hidden="true" />;
    case "History":
      return <History className={className} aria-hidden="true" />;
    case "Bot":
      return <Bot className={className} aria-hidden="true" />;
    case "PhoneCall":
      return <PhoneCall className={className} aria-hidden="true" />;
    case "Workflow":
      return <Workflow className={className} aria-hidden="true" />;
    case "Sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    case "Upload":
      return <Upload className={className} aria-hidden="true" />;
    case "FileText":
      return <FileText className={className} aria-hidden="true" />;
    case "Share2":
      return <Share2 className={className} aria-hidden="true" />;
    case "CalendarClock":
      return <CalendarClock className={className} aria-hidden="true" />;
    case "ContactRound":
      return <ContactRound className={className} aria-hidden="true" />;
    case "UsersRound":
      return <UsersRound className={className} aria-hidden="true" />;
    case "UserRoundCheck":
      return <UserRoundCheck className={className} aria-hidden="true" />;
    case "Network":
      return <Network className={className} aria-hidden="true" />;
    case "Handshake":
      return <Handshake className={className} aria-hidden="true" />;
    case "ChartNoAxesCombined":
      return <ChartNoAxesCombined className={className} aria-hidden="true" />;
  }
}
