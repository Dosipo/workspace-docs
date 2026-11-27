import { defineMarkdownComponent } from '@comark/vue'
import highlight from '@comark/vue/plugins/highlight'
import html from '@comark/vue/plugins/html'
import components from '@comark/vue/plugins/components'
import alert from '@comark/vue/plugins/alert'
import summary from '@comark/vue/plugins/summary'
import DocAttachment from './content/DocAttachment.vue'

export default defineMarkdownComponent({
  name: 'AssistantComark',
  plugins: [
    highlight(),
    html(),
    components(),
    alert(),
    summary(),
  ],
  components: {
    DocAttachment,
    'doc-attachment': DocAttachment,
  },
  class: 'comark-assistant *:first:mt-0 *:last:mb-0 text-[13.5px] leading-relaxed',
})

