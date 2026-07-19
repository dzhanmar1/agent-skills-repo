// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	integrations: [
		starlight({
			title: 'AI Agent Skills',
			customCss: ['./src/styles/custom.css'],
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/dzhanmar/agent-skills' }],
			sidebar: [
				{
					label: 'Prompts',
					items: [{ autogenerate: { directory: 'prompts' } }],
				},
				{
					label: 'Skills',
					items: [
						{
							label: 'Coding',
							items: [{ autogenerate: { directory: 'skills/coding' } }],
						},
						{
							label: 'Planning',
							items: [{ autogenerate: { directory: 'skills/planning' } }],
						},
						{
							label: 'QA & Testing',
							items: [{ autogenerate: { directory: 'skills/qa' } }],
						},
					],
				},
			],
		}),
	],
});
