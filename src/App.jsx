import { Analytics } from '@vercel/analytics/react';
import Header from './components/Header';
import Hero from './components/Hero';
import Lineup from './components/Lineup';
import HowTo from './components/HowTo';
import Store from './components/Store';
import FAQ from './components/FAQ';
import Footer from './components/Footer';
import OrderBar from './components/Order';
import { LangProvider } from './lib/i18n';
import { OrderProvider } from './lib/orderStore';
import './App.css';
import './vff.css';

export default function App() {
  return (
    <LangProvider>
      <OrderProvider>
        <Header />
        <main>
          <Hero />
          <Lineup />
          <HowTo part="size" />
          <Store />
          <HowTo part="how" />
          <FAQ />
        </main>
        <Footer />
        <OrderBar />
        <Analytics />
      </OrderProvider>
    </LangProvider>
  );
}
