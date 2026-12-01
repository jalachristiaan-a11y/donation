import { useState } from 'react';

interface ClothingItemPhotoProps {
    name?: string | null;
    category?: string | null;
    className?: string;
}

export default function ClothingItemPhoto({
    name = '',
    category = '',
    className = '',
}: ClothingItemPhotoProps) {
    const itemType = `${name} ${category}`.toLowerCase();
    const image = /shoe|footwear|boot|sneaker/.test(itemType)
        ? 'footwear.jpg'
        : /coat|jacket|hoodie|sweater|sweatshirt/.test(itemType)
        ? 'outerwear.jpg'
        : /pant|trouser|jean|short/.test(itemType)
          ? 'bottoms.jpg'
          : /dress|skirt/.test(itemType)
            ? 'dress.jpg'
            : 'apparel.jpg';
    const [imageFailed, setImageFailed] = useState(false);
    const iconPath = /shoe|footwear|boot|sneaker/.test(itemType)
        ? 'M3 14.5c2.5 0 4.5-2 5.5-5l2 1.5c1.8 1.4 3.8 2 6 2h2a2 2 0 012 2v2H3v-2.5zM8.5 9.5l1-3 2 1.5-1 3'
        : /coat|jacket|hoodie|sweater|sweatshirt/.test(itemType)
          ? 'M8 4L4 6l-2 6 3 1 1-3v10h12V10l1 3 3-1-2-6-4-2-2 3h-4L8 4z'
          : /pant|trouser|jean|short/.test(itemType)
            ? 'M6 3h12l-1 18h-4l-1-9-1 9H7L6 3z'
            : /dress|skirt/.test(itemType)
              ? 'M9 3h6l1 5 4 12H4L8 8l1-5zM8 8h8'
              : 'M4 5h16v15H4zM8 5V3h8v2M4 10h16';

    return (
        <div
            role="img"
            aria-label={`${name || category || 'Clothing'} example photo`}
            className={`flex items-center justify-center bg-[#E9EDE8] text-[#0E4735] ${className}`}
        >
            {!imageFailed ? (
                <img
                    src={`/images/clothing/${image}`}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                    onError={() => setImageFailed(true)}
                />
            ) : (
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-10 w-10">
                    <path d={iconPath} />
                </svg>
            )}
        </div>
    );
}
