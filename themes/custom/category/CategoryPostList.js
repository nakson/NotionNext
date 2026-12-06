import { siteConfig } from '@/lib/config'
import BlogPostListPage from '../components/BlogPostListPage'
import BlogPostListScroll from '../components/BlogPostListScroll'
import SearchInput from '../components/SearchInput'
import SlotBar from '../components/SlotBar'
import CategoryCorridorStrip from '../components/pixel-walk/CategoryCorridorStrip'
import { useRouter } from 'next/router'
import { resolveCategoryViewId } from './registry'
import FineDiningMenuCategoryView from './views/FineDiningMenuCategoryView'
import EssayIndexCategoryView from './views/EssayIndexCategoryView'
import ReadingGalleryCategoryView from './views/ReadingGalleryCategoryView'
import MusicNotesCategoryView from './views/MusicNotesCategoryView'

const CATEGORY_VIEW_COMPONENTS = {
  'fine-dining-menu': FineDiningMenuCategoryView,
  'essay-index': EssayIndexCategoryView,
  'reading-poster-gallery': ReadingGalleryCategoryView,
  'music-notes': MusicNotesCategoryView
}

/**
 * 分类列表入口 — 顶廊全宽 sticky，正文仍 max-w-3xl
 */
export default function CategoryPostList(props) {
  const router = useRouter()
  const routeCategory = Array.isArray(router.query?.category)
    ? router.query.category[0]
    : router.query?.category
  // fallback 期间 props.category 可能尚未返回，需用路由参数保持专属视图不白屏
  const category = props.category || routeCategory
  const viewId = resolveCategoryViewId(category)
  const CustomView = CATEGORY_VIEW_COMPONENTS[viewId]

  const corridor = <CategoryCorridorStrip category={category} />

  if (CustomView) {
    return (
      <div className='category-page-shell'>
        {corridor}
        <div className='category-page-shell__content'>
          <CustomView {...props} category={category} />
        </div>
      </div>
    )
  }

  return (
    <div className='category-page-shell'>
      {corridor}
      <div className='category-page-shell__content pt-2 lg:pt-6 overflow-hidden'>
        <SlotBar {...props} />
        <div className='mt-4 mb-8 max-lg:pr-14 lg:pr-24'>
          <SearchInput {...props} />
        </div>
        {siteConfig('POST_LIST_STYLE') === 'page' ? (
          <BlogPostListPage {...props} />
        ) : (
          <BlogPostListScroll {...props} />
        )}
      </div>
    </div>
  )
}
