import { useEffect } from 'react';

export default function PageHead({ title, description }) {
  useEffect(() => {
    document.title = title ? `${title} | Shopyra` : 'Shopyra | Crystal Commerce';
    
    if (description) {
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = description;
    }
  }, [title, description]);

  return null;
}
