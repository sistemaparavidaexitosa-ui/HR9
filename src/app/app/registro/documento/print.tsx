"use client";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui";
export const Print = () => <Button className="no-print" onClick={() => window.print()}><Printer className="size-4" />Guardar como PDF</Button>;
