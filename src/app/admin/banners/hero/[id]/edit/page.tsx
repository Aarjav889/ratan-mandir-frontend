"use client";

import HeroSlideForm from "@/components/admin/HeroSlideForm";

export default function EditHeroSlidePage({ params }: { params: { id: string } }) {
  return (
    <div>
      <h1 className="mb-6 font-marcellus text-2xl text-maroonDeep">Edit hero slide</h1>
      <HeroSlideForm slideId={params.id} />
    </div>
  );
}
