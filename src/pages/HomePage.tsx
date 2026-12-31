import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreateGroupWizard } from "@/components/group/CreateGroupWizard";
import { Hero } from "@/components/home/Hero";
import { JoinAndDemo } from "@/components/home/JoinAndDemo";
import { ClosingSection, FeaturesSection, HowItWorksSection } from "@/components/home/Sections";
import { ensureDemoGroup } from "@/lib/demo";
import { encodeInviteConfig } from "@/lib/inviteLink";

export function HomePage() {
  const navigate = useNavigate();
  const [wizardOpen, setWizardOpen] = useState(false);

  const openDemo = () => {
    const slug = ensureDemoGroup();
    navigate(`/g/${slug}#cfg=${encodeInviteConfig({ v: 1, m: "local" })}`);
  };

  return (
    <>
      <Hero onCreate={() => setWizardOpen(true)} onDemo={openDemo} />
      <JoinAndDemo onDemo={openDemo} />
      <HowItWorksSection />
      <FeaturesSection />
      <ClosingSection onCreate={() => setWizardOpen(true)} onDemo={openDemo} />
      <CreateGroupWizard open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </>
  );
}
