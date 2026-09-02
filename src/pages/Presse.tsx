import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Crown, ArrowRight, Download, Mail, MapPin, Users, ShieldCheck, TrendingUp, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Seo } from "@/components/seo/Seo";

type PublicStats = {
  members: number;
  verified: number;
  active_cities: number;
  dossier_completion: number;
  dossier_started: number;
  dossier_completion_started: number;
  documented_cities: number;
};

const DOSSIER_URL = "/Aurea_Student_Dossier_Partenariat.pdf";
const CONTACT_EMAIL = "contactaureastudent@gmail.com";

const Presse = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    (supabase as any).rpc("get_public_stats").then(({ data }: { data: PublicStats | null }) => {
      if (data) setStats(data);
    });
  }, []);

  const kpis = [
    { icon: Users, label: "Étudiants inscrits", value: stats ? `${stats.members}` : "—" },
    { icon: MapPin, label: "Villes actives", value: stats ? `${stats.active_cities}` : "—" },
    {
      icon: ShieldCheck,
      label: "Villes documentées (guides & ressources)",
      value: stats ? `${stats.documented_cities}` : "—",
    },
    {
      icon: TrendingUp,
      label: "Complétion moyenne du Dossier (dossiers démarrés)",
      value: stats ? `${stats.dossier_completion_started}%` : "—",
    },
  ];

  const audiences = [
    {
      emoji: "🏛️",
      title: "Institutions & réseaux",
      text: "Campus France, CROUS, services relations internationales, collectivités : relais d'information vers les étudiants internationaux, sans engagement financier.",
    },
    {
      emoji: "🎓",
      title: "Associations & BDE",
      text: "Associations d'étudiants africains, BDE, AGORAé, Nightline : co-animation, entraide et diffusion de ressources locales fiables.",
    },
    {
      emoji: "🤝",
      title: "Partenaires services",
      text: "Banques, assurances/mutuelles, logement, transfert d'argent, télécoms : placement contextuel et transparent, aucune revente de données.",
    },
  ];

  return (
    <main className="min-h-screen bg-background">
      <Seo
        title="Partenaires & Presse | Aurea Student"
        description="Dossier de partenariat Aurea Student en téléchargement, chiffres clés de la plateforme et contact presse pour institutions, associations et sponsors."
        path="/presse"
      />

      {/* Top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur-sm">
        <div className="flex cursor-pointer items-center gap-2.5" onClick={() => navigate("/")}>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl gold-gradient">
            <Crown className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="text-base font-extrabold">
            <span className="gold-text">Aurea</span> <span className="text-foreground">Student</span>
          </span>
        </div>
        <button
          onClick={() => navigate("/auth")}
          className="flex items-center gap-1.5 rounded-full gold-gradient px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 cursor-pointer"
        >
          Rejoindre <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      <div className="mx-auto max-w-2xl px-4 py-8">
        {/* Hero */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <span className="inline-block rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-primary">
            Partenaires · Presse
          </span>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight text-foreground">
            Aider les étudiants internationaux à s'installer, s'intégrer et s'épanouir en France
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Aurea Student est une plateforme française qui rassemble démarches administratives, ressources locales
            vérifiées, entraide étudiante et sécurité, ville par ville. Cette page réunit tout ce dont un partenaire,
            un relais institutionnel ou un journaliste a besoin.
          </p>
        </motion.div>

        {/* KPIs */}
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-muted-foreground">Chiffres clés</h2>
          <div className="grid grid-cols-2 gap-3">
            {kpis.map((k, i) => (
              <motion.div
                key={k.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-3xl border border-border bg-card p-4"
              >
                <k.icon className="mb-2 h-4 w-4 text-primary" />
                <p className="text-2xl font-extrabold leading-none text-foreground">{k.value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{k.label}</p>
              </motion.div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground/70">
            Données agrégées, mises à jour en direct depuis la plateforme. Aucune donnée personnelle n'est exposée.
            {stats ? ` ${stats.dossier_started} étudiants ont déjà démarré leur dossier administratif.` : ""}
          </p>
        </section>

        {/* Dossier */}
        <section className="mt-8 rounded-3xl border border-primary/20 bg-primary/5 p-5">
          <div className="flex items-start gap-3">
            <FileText className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-foreground">Dossier de partenariat (PDF)</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Vision, fonctionnalités complètes, dimension sociale, sécurité, conformité RGPD, feuille de route et
                formes de partenariat possibles.
              </p>
              <a
                href={DOSSIER_URL}
                download
                className="mt-3 inline-flex items-center gap-2 rounded-2xl gold-gradient px-4 py-2.5 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                Télécharger le dossier
              </a>
            </div>
          </div>
        </section>

        {/* Audiences */}
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Avec qui nous travaillons
          </h2>
          <div className="space-y-3">
            {audiences.map((a) => (
              <div key={a.title} className="flex gap-4 rounded-3xl border border-border bg-card p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-secondary text-xl">
                  {a.emoji}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">{a.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{a.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section className="mt-8 rounded-3xl border border-border bg-card p-5">
          <h2 className="text-base font-bold text-foreground">Contact partenariats & presse</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Interviews, demandes de visuels, relais dans une newsletter ou proposition de partenariat : réponse sous
            48 h.
          </p>
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=Partenariat%20Aurea%20Student`}
            className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/10 px-4 py-2.5 text-xs font-bold text-primary transition-colors hover:bg-primary/15"
          >
            <Mail className="h-3.5 w-3.5" />
            {CONTACT_EMAIL}
          </a>
        </section>

        <p className="mt-8 text-center text-xs text-muted-foreground/60">
          <a href="/legal" className="transition-colors hover:text-muted-foreground">
            Mentions légales · CGU · Confidentialité
          </a>
        </p>
      </div>
    </main>
  );
};

export default Presse;
