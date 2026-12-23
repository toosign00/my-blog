import { PostGrid } from '@/components/features/post/PostGrid';
import type { Post } from '@/types/post.types';

interface RecommendProps {
  posts: Post[];
}

export const Recommend = ({ posts }: RecommendProps) => {
  return (
    <section
      data-action='recommend_click'
      aria-labelledby='recommendation-heading'
      className='column gap-6'
    >
      <h3 className='section-heading text-primary' id='recommendation-heading'>
        Check them out
      </h3>
      <PostGrid className='mb-14' posts={posts} />
    </section>
  );
};
