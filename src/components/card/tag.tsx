import React from "react";

const Tag = ({ tagName, PostStyle = false }: { tagName: string; PostStyle?: boolean; className?: string }) => (
    <span className={PostStyle
        ? 'rounded-lg bg-gray-100 px-2 py-1 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-200'
        : 'rounded-lg border border-gray-400 px-2 py-1 text-xs text-gray-700 dark:border-gray-600 dark:text-gray-200'}>
        {tagName}
    </span>
);

export default Tag;
