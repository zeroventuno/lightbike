import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { BluetoothProvider } from "@/components/BluetoothProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "Light Watts",
    description: "Control IKEA DIRIGERA lights with your Smart Trainer",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className={`${inter.className} bg-zinc-950 text-zinc-100 min-h-screen`}>
                <BluetoothProvider>
                    {children}
                </BluetoothProvider>
            </body>
        </html>
    );
}
