"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { AssistantToggle } from "./assistant-toggle";

const Chat = dynamic(
  () => import("./catering-assistant").then((module) => module.CateringAssistant),
  { loading: () => <AssistantToggle loading /> },
);

export function AssistantLauncher() {
  const [started, start] = useState(false);
  return started ? <Chat initialOpen /> : <AssistantToggle onClick={() => start(true)} />;
}
