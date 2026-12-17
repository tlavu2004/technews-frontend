import type { Editor, EditorConfig } from 'ckeditor5';
import { decodeUpload } from '../../domain';
import { readApi } from '../api/response';
import { apiFetch } from '../api/client';
import { useState, useEffect, useRef, useMemo } from 'react';
import { CKEditor as CKEditorComponent, useCKEditorCloud } from '@ckeditor/ckeditor5-react';
import { API_ENDPOINTS } from '../../config';

function isInsideHighlight(container: HTMLElement) {
    const selection = container.ownerDocument.getSelection();
    const node = selection?.anchorNode;
    if (!selection?.isCollapsed || !node || !container.contains(node)) return false;

    const element = node instanceof Element ? node : node.parentElement;
    const marker = element?.closest('mark[class*="marker-"], span.marker');
    if (!marker || !marker.closest('.ck-editor__editable')) return false;

    // A marker can contain several text nodes, e.g. when only part is bold.
    const range = container.ownerDocument.createRange();
    range.selectNodeContents(marker);
    range.setEnd(node, selection.anchorOffset);
    if (!range.toString()) return false;
    range.selectNodeContents(marker);
    range.setStart(node, selection.anchorOffset);
    return range.toString().length > 0;
}

function configureImageUpload(editor: Editor, onUploadChange: (delta: number) => void) {
    editor.plugins.get('FileRepository').createUploadAdapter = (loader) => {
        const controller = new AbortController();
        return {
            async upload() {
                onUploadChange(1);
                try {
                    const image = new FormData();
                    const file = await loader.file;
                    if (!file) throw new Error('No image selected.');
                    image.append('image', file);
                    const response = await apiFetch(API_ENDPOINTS.UPLOAD_POST_IMAGE, {
                        method: 'POST',
                        session: true,
                        body: image,
                        signal: controller.signal
                    });
                    const result = await readApi(response, decodeUpload);
                    if (!response.ok || !result.success || !result.url) {
                        throw new Error(result.message || 'Image upload failed.');
                    }
                    return { default: result.url };
                } finally {
                    onUploadChange(-1);
                }
            },
            abort() {
                controller.abort();
            }
        };
    };
}
import '../../index.css';

const LICENSE_KEY =
    'eyJhbGciOiJFUzI1NiJ9.eyJleHAiOjE3Njc5MTY3OTksImp0aSI6IjFhMDIzZDA5LTUwZmYtNDQ4Zi04ZDA0LTViZDdiODZlZDA1YyIsInVzYWdlRW5kcG9pbnQiOiJodHRwczovL3Byb3h5LWV2ZW50LmNrZWRpdG9yLmNvbSIsImRpc3RyaWJ1dGlvbkNoYW5uZWwiOlsiY2xvdWQiLCJkcnVwYWwiXSwiZmVhdHVyZXMiOlsiRFJVUCJdLCJ2YyI6IjdhZjQ3NTliIn0.ecMukZfOzw76OzGxJLavvJ4fKSY0pEoT_k1JKQxKdITkoyjDFgjDaF4jj_lFcl7tu7FqHIfR3Cf7oulF4WZSeQ';

const CKEditor = ({ onChange, initialData, onUploadChange, disabled, onError }: { onChange: (content: string) => void; initialData: string; onUploadChange: (delta: number) => void; disabled?: boolean; onError: () => void }) => {
    const editorContainerRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<HTMLDivElement>(null);
    const [isLayoutReady, setIsLayoutReady] = useState(false);
    useEffect(() => {
        const container = editorRef.current;
        if (!container) return;
        const updateCaret = () => {
            container.classList.toggle('caret-inside-highlight', isInsideHighlight(container));
        };
        const doc = container.ownerDocument;
        doc.addEventListener('selectionchange', updateCaret);
        container.addEventListener('input', updateCaret);
        return () => {
            doc.removeEventListener('selectionchange', updateCaret);
            container.removeEventListener('input', updateCaret);
        };
    }, []);

    const cloud = useCKEditorCloud({ version: '44.1.0' });
    useEffect(() => {
        if (cloud.status === 'error') onError();
    }, [cloud.status, onError]);

    useEffect(() => {
        setIsLayoutReady(true);

        const handleResize = () => {
            if (editorContainerRef.current) {
                editorContainerRef.current.style.width = '100%';
            }
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    const { ClassicEditor, editorConfig } = useMemo(() => {
        if (cloud.status !== 'success' || !isLayoutReady) {
            return {};
        }

        const {
            ClassicEditor,
            Alignment,
            Autoformat,
            AutoImage,
            AutoLink,
            Autosave,
            BalloonToolbar,
            BlockQuote,
            BlockToolbar,
            Bold,
            Bookmark,
            Code,
            CodeBlock,
            Essentials,
            FindAndReplace,
            FontBackgroundColor,
            FontColor,
            FontFamily,
            FontSize,
            GeneralHtmlSupport,
            Heading,
            Highlight,
            HorizontalLine,
            HtmlEmbed,
            ImageBlock,
            ImageCaption,
            ImageInline,
            ImageInsert,
            ImageInsertViaUrl,
            ImageResize,
            ImageStyle,
            ImageTextAlternative,
            ImageToolbar,
            ImageUpload,
            Indent,
            IndentBlock,
            Italic,
            Link,
            LinkImage,
            List,
            ListProperties,
            MediaEmbed,
            Paragraph,
            RemoveFormat,
            SourceEditing,
            SpecialCharacters,
            Strikethrough,
            Style,
            Subscript,
            Superscript,
            Table,
            TableCaption,
            TableCellProperties,
            TableColumnResize,
            TableProperties,
            TableToolbar,
            TextTransformation,
            TodoList,
            Underline
        } = cloud.CKEditor;

        return {
            ClassicEditor,
            editorConfig: {
                toolbar: {
                    items: [
                        'sourceEditing',
                        '|',
                        'heading',
                        'style',
                        '|',
                        'fontSize',
                        'fontFamily',
                        'fontColor',
                        'fontBackgroundColor',
                        '|',
                        'bold',
                        'italic',
                        'underline',
                        '|',
                        'link',
                        'insertImage',
                        'insertTable',
                        'highlight',
                        'blockQuote',
                        'codeBlock',
                        '|',
                        'alignment',
                        '|',
                        'bulletedList',
                        'numberedList',
                        'todoList',
                        'outdent',
                        'indent'
                    ],
                    shouldNotGroupWhenFull: false
                },
                plugins: [
                    Alignment,
                    Autoformat,
                    AutoImage,
                    AutoLink,
                    Autosave,
                    BalloonToolbar,
                    BlockQuote,
                    BlockToolbar,
                    Bold,
                    Bookmark,
                    Code,
                    CodeBlock,
                    Essentials,
                    FindAndReplace,
                    FontBackgroundColor,
                    FontColor,
                    FontFamily,
                    FontSize,
                    GeneralHtmlSupport,
                    Heading,
                    Highlight,
                    HorizontalLine,
                    HtmlEmbed,
                    ImageBlock,
                    ImageCaption,
                    ImageInline,
                    ImageInsert,
                    ImageInsertViaUrl,
                    ImageResize,
                    ImageStyle,
                    ImageTextAlternative,
                    ImageToolbar,
                    ImageUpload,
                    Indent,
                    IndentBlock,
                    Italic,
                    Link,
                    LinkImage,
                    List,
                    ListProperties,
                    MediaEmbed,
                    Paragraph,
                    RemoveFormat,
                    SourceEditing,
                    SpecialCharacters,
                    Strikethrough,
                    Style,
                    Subscript,
                    Superscript,
                    Table,
                    TableCaption,
                    TableCellProperties,
                    TableColumnResize,
                    TableProperties,
                    TableToolbar,
                    TextTransformation,
                    TodoList,
                    Underline
                ],
                extraPlugins: [function ImageUploadAdapter(editor: Editor) {
                    configureImageUpload(editor, onUploadChange);
                }],
                balloonToolbar: ['bold', 'italic', '|', 'link', 'insertImage', '|', 'bulletedList', 'numberedList'],
                blockToolbar: [
                    'fontSize',
                    'fontColor',
                    'fontBackgroundColor',
                    '|',
                    'bold',
                    'italic',
                    '|',
                    'link',
                    'insertImage',
                    'insertTable',
                    '|',
                    'bulletedList',
                    'numberedList',
                    'outdent',
                    'indent'
                ],
                fontFamily: {
                    supportAllValues: true
                },
                fontSize: {
                    options: [10, 12, 14, 'default', 18, 20, 22],
                    supportAllValues: true
                },
                heading: {
                    options: [
                        {
                            model: 'paragraph',
                            title: 'Paragraph',
                            class: 'ck-heading_paragraph'
                        },
                        {
                            model: 'heading1',
                            view: 'h1',
                            title: 'Heading 1',
                            class: 'ck-heading_heading1'
                        },
                        {
                            model: 'heading2',
                            view: 'h2',
                            title: 'Heading 2',
                            class: 'ck-heading_heading2'
                        },
                        {
                            model: 'heading3',
                            view: 'h3',
                            title: 'Heading 3',
                            class: 'ck-heading_heading3'
                        },
                        {
                            model: 'heading4',
                            view: 'h4',
                            title: 'Heading 4',
                            class: 'ck-heading_heading4'
                        },
                        {
                            model: 'heading5',
                            view: 'h5',
                            title: 'Heading 5',
                            class: 'ck-heading_heading5'
                        },
                        {
                            model: 'heading6',
                            view: 'h6',
                            title: 'Heading 6',
                            class: 'ck-heading_heading6'
                        }
                    ]
                },
                htmlSupport: {
                    allow: [
                        {
                            name: /^.*$/,
                            styles: true,
                            attributes: true,
                            classes: true
                        }
                    ]
                },
                image: {
                    toolbar: [
                        'toggleImageCaption',
                        'imageTextAlternative',
                        '|',
                        'imageStyle:inline',
                        'imageStyle:wrapText',
                        'imageStyle:breakText',
                        '|',
                        'resizeImage'
                    ]
                },
                licenseKey: LICENSE_KEY,
                link: {
                    addTargetToExternalLinks: true,
                    defaultProtocol: 'https://',
                    decorators: {
                        toggleDownloadable: {
                            mode: 'manual',
                            label: 'Downloadable',
                            attributes: {
                                download: 'file'
                            }
                        }
                    }
                },
                list: {
                    properties: {
                        styles: true,
                        startIndex: true,
                        reversed: true
                    }
                },
                menuBar: {
                    isVisible: true
                },
                placeholder: 'Type or paste your content here!',
                style: {
                    definitions: [
                        {
                            name: 'Article category',
                            element: 'h3',
                            classes: ['category']
                        },
                        {
                            name: 'Title',
                            element: 'h2',
                            classes: ['document-title']
                        },
                        {
                            name: 'Subtitle',
                            element: 'h3',
                            classes: ['document-subtitle']
                        },
                        {
                            name: 'Info box',
                            element: 'p',
                            classes: ['info-box']
                        },
                        {
                            name: 'Side quote',
                            element: 'blockquote',
                            classes: ['side-quote']
                        },
                        {
                            name: 'Marker',
                            element: 'span',
                            classes: ['marker']
                        },
                        {
                            name: 'Spoiler',
                            element: 'span',
                            classes: ['spoiler']
                        },
                        {
                            name: 'Code (dark)',
                            element: 'pre',
                            classes: ['fancy-code', 'fancy-code-dark']
                        },
                        {
                            name: 'Code (bright)',
                            element: 'pre',
                            classes: ['fancy-code', 'fancy-code-bright']
                        }
                    ]
                },
                table: {
                    contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells', 'tableProperties', 'tableCellProperties']
                }
            } satisfies EditorConfig
        };
    }, [cloud, isLayoutReady, onUploadChange]);

    return (
        <div className="min-w-0 w-full">
            {!ClassicEditor && cloud.status !== 'error' && <p role="status">Loading editor…</p>}
            <div
                className="editor-container editor-container_classic-editor editor-container_include-style w-full"
                ref={editorContainerRef}
            >
                <div className="editor-container__editor text-black w-full">
                    <div ref={editorRef}>
                        {ClassicEditor && editorConfig && (
                            <CKEditorComponent
                                editor={ClassicEditor}
                                config={editorConfig}
                                data={initialData}
                                disabled={disabled}
                                onReady={editor => editor.ui.getEditableElement()?.setAttribute('aria-label', 'Post content')}
                                onChange={(event, editor) => {
                                    const data = editor.getData();
                                    onChange(data);
                                }}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CKEditor;
