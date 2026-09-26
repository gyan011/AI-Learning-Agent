import {
  BarChart3,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Map,
  Mic2,
  MessageSquare,
} from "lucide-react";

export const navigationItems = [
  {
    name: "Dashboard",
    description: "Your learning overview",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "AI Tutor",
    description: "Ask questions and learn",
    path: "/tutor",
    icon: MessageSquare,
  },
  {
    name: "Smart Quiz",
    description: "Test your knowledge",
    path: "/quiz",
    icon: ClipboardCheck,
  },
  {
    name: "Interview",
    description: "Practice technical interviews",
    path: "/interview",
    icon: Mic2,
  },
  {
    name: "Learning Planner",
    description: "Plan what to study next",
    path: "/planner",
    icon: Map,
  },
  {
    name: "Evaluation",
    description: "Evaluate your answers",
    path: "/evaluation",
    icon: BarChart3,
  },
  {
    name: "Documents",
    description: "Manage study documents",
    path: "/documents",
    icon: FileText,
  },
  {
    name: "AI Usage",
    description: "View AI usage analytics",
    path: "/usage",
    icon: BarChart3,
  },
];
