"use client";

import dynamic from "next/dynamic";

const ContactBackdrop = dynamic(() => import("@/components/domains/DomainsBackdrop"), { ssr: false });

export default ContactBackdrop;
