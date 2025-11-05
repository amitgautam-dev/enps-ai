import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Basic HTML sanitization - allows only safe formatting tags
 * This is a simple sanitizer for trusted content (survey creators)
 * For production, consider using a library like DOMPurify for more robust sanitization
 */
export function sanitizeHtml(html: string): string {
  if (!html) return '';
  
  // Safety check for browser environment
  if (typeof document === 'undefined') {
    return html; // Return as-is if not in browser (shouldn't happen in this app)
  }
  
  // Create a temporary div to parse and sanitize HTML
  const div = document.createElement('div');
  div.innerHTML = html;
  
  // Allowed tags and attributes
  const allowedTags = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'a', 'span', 'font'];
  const allowedAttributes = {
    'a': ['href', 'target', 'rel'],
    'span': ['style'],
    'font': ['color', 'style']
  };
  
  // Validate and sanitize CSS color in style attribute
  const sanitizeStyle = (style: string): string => {
    // Extract color from style
    const colorMatch = style.match(/color\s*:\s*([^;]+)/i);
    if (colorMatch) {
      const colorValue = colorMatch[1].trim();
      // Validate it's a valid color (hex, rgb, rgba, or named color)
      const colorRegex = /^(#[0-9a-f]{3,8}|rgb\(|rgba\(|hsl\(|hsla\(|[a-z]+)$/i;
      if (colorRegex.test(colorValue)) {
        return `color: ${colorValue}`;
      }
    }
    return '';
  };
  
  // Recursively sanitize
  const sanitizeNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || '';
    }
    
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as Element;
      const tagName = element.tagName.toLowerCase();
      
      if (allowedTags.includes(tagName)) {
        let attributes = '';
        const allowedAttrs = allowedAttributes[tagName as keyof typeof allowedAttributes];
        if (allowedAttrs) {
          allowedAttrs.forEach(attr => {
            const value = element.getAttribute(attr);
            if (value) {
              // Basic URL validation for href
              if (attr === 'href') {
                try {
                  new URL(value);
                  attributes += ` ${attr}="${value.replace(/"/g, '&quot;')}"`;
                } catch {
                  // Invalid URL, skip
                }
              } else if (attr === 'style') {
                // Sanitize style attribute - only allow color
                const sanitizedStyle = sanitizeStyle(value);
                if (sanitizedStyle) {
                  attributes += ` ${attr}="${sanitizedStyle.replace(/"/g, '&quot;')}"`;
                }
              } else if (attr === 'color') {
                // Allow color attribute on font tag (legacy support)
                const colorRegex = /^(#[0-9a-f]{3,8}|rgb\(|rgba\(|hsl\(|hsla\(|[a-z]+)$/i;
                if (colorRegex.test(value)) {
                  attributes += ` ${attr}="${value.replace(/"/g, '&quot;')}"`;
                }
              } else {
                attributes += ` ${attr}="${value.replace(/"/g, '&quot;')}"`;
              }
            }
          });
        }
        
        let innerHTML = '';
        Array.from(node.childNodes).forEach(child => {
          innerHTML += sanitizeNode(child);
        });
        
        return `<${tagName}${attributes}>${innerHTML}</${tagName}>`;
      } else {
        // Tag not allowed, just return its text content
        let innerHTML = '';
        Array.from(node.childNodes).forEach(child => {
          innerHTML += sanitizeNode(child);
        });
        return innerHTML;
      }
    }
    
    return '';
  };
  
  let sanitized = '';
  Array.from(div.childNodes).forEach(child => {
    sanitized += sanitizeNode(child);
  });
  
  return sanitized || html; // Fallback to original if sanitization fails
}

