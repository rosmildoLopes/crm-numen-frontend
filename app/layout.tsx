import './globals.css';
import Shell from '@/components/Shell';
export const metadata={title:'Academia Numen | CRM',description:'CRM comercial de Academia Numen'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="es"><body><Shell>{children}</Shell></body></html>;}
